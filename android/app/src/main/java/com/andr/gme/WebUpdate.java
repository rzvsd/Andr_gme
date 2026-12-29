package com.andr.gme;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.PrivateKey;
import java.security.spec.MGF1ParameterSpec;
import java.util.HashSet;
import java.util.Properties;
import java.util.Set;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import javax.crypto.spec.SecretKeySpec;

/**
 * The downloaded versions of the game (docs/PHONE_UPDATES.md): each in its own folder, with a small state file beside them.
 * A new one waits for the next start. If it never says it runs, the start after that goes back to the one before it.
 * No Android classes here, so a plain unit test covers it.
 */
final class WebUpdate {
    static final String MAGIC = "LOU1";
    private static final String PART = "part"; // a version that is still coming

    private final File root;
    private final File stateFile;
    private final Properties state = new Properties();

    WebUpdate(File root) {
        this.root = root;
        stateFile = new File(root, "state.properties");
        try (InputStream in = new FileInputStream(stateFile)) {
            state.load(in);
        } catch (IOException | IllegalArgumentException e) {
            state.clear(); // the first start, or a broken file: the game inside the app
        }
    }

    /** The folder to show at this start, or null for the game inside the app. `installedAt`: when the app itself was installed. */
    synchronized File start(long installedAt) throws IOException {
        if (!String.valueOf(installedAt).equals(get("installedAt"))) { // a new app brings its own, newer game
            state.clear();
            set("installedAt", String.valueOf(installedAt));
        } else if (!get("next").isEmpty()) {
            if (isReady()) set("previous", get("current"));
            set("current", get("next"));
            set("next", "");
            set("ready", "");
            set("tried", "");
        }
        if (!get("current").isEmpty() && !isReady()) {
            if (get("tried").isEmpty()) {
                set("tried", "yes");
            } else { // it was opened once and never ran
                set("bad", get("current"));
                set("current", get("previous"));
                set("previous", "");
                set("ready", "yes");
            }
        }
        File dir = folder(get("current"));
        if (dir != null && !new File(dir, "index.html").isFile()) {
            set("current", "");
            dir = null;
        }
        write();
        clean();
        return dir;
    }

    /** The game on the screen runs. */
    synchronized void ready() throws IOException {
        if (isReady()) return;
        set("ready", "yes");
        write();
    }

    /** True when `build` is worth a download: newer than the running one, not waiting already, and not one that failed. */
    synchronized boolean wants(long build, long running) {
        String id = String.valueOf(build);
        return build > running && !id.equals(get("next")) && !id.equals(get("bad"));
    }

    synchronized boolean waiting() {
        return !get("next").isEmpty();
    }

    /** Where a file of a version comes from: the public page (opened with the key), or the game inside the app. */
    interface Source {
        /** The file, or null when it is not there. */
        InputStream open(String name) throws IOException;
    }

    /**
     * Puts a version together, one file at a time, and shows it from the next start on. `index` has a line for each file:
     * its SHA-256, a space, its path. A file the phone already has is copied, so an update downloads only what changed.
     * What a broken download brought stays in "part" for the next try. Not synchronized: it can take minutes.
     */
    void install(long build, String index, Source inApp, Source page) throws IOException {
        File part = new File(root, PART);
        File running;
        synchronized (this) {
            running = folder(get("current"));
        }
        Set<String> wanted = new HashSet<>();
        for (String line : index.split("\n")) {
            if (line.isEmpty()) continue;
            if (!line.matches("[0-9a-f]{64} .+")) throw new IOException("not a list of files");
            String hash = line.substring(0, 64);
            String path = line.substring(65);
            File file = new File(part, path);
            if (!file.getCanonicalPath().startsWith(part.getCanonicalPath() + File.separator)) throw new IOException("a path outside the update");
            wanted.add(file.getCanonicalPath());
            if (hash.equals(hashOf(file))) continue;
            File here = running == null ? null : new File(running, path);
            Source onPhone = (name) -> here != null && here.isFile() ? new FileInputStream(here) : null;
            if (hash.equals(copy(onPhone, path, file)) || hash.equals(copy(inApp, path, file))) continue;
            if (!hash.equals(copy(page, hash, file))) throw new IOException("a file is missing or broken: " + path);
        }
        keepOnly(wanted, part);
        if (!new File(part, "index.html").isFile()) throw new IOException("no index.html in the update");
        synchronized (this) {
            String id = String.valueOf(build);
            File dir = new File(root, id);
            delete(dir);
            if (!part.renameTo(dir)) throw new IOException("cannot keep the update");
            set("next", id);
            write();
        }
    }

    /** Opens what scripts/pack-owner.mjs made: magic, length and RSA-wrapped AES key, 12-byte nonce, AES-GCM text. */
    static byte[] decrypt(byte[] blob, PrivateKey key) throws GeneralSecurityException {
        try {
            ByteBuffer in = ByteBuffer.wrap(blob);
            byte[] magic = new byte[4];
            in.get(magic);
            if (!MAGIC.equals(new String(magic, StandardCharsets.US_ASCII))) throw new GeneralSecurityException("not an update");
            byte[] wrapped = new byte[in.getShort() & 0xffff];
            in.get(wrapped);
            byte[] nonce = new byte[12];
            in.get(nonce);
            Cipher rsa = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
            rsa.init(Cipher.DECRYPT_MODE, key,
                new OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA256, PSource.PSpecified.DEFAULT));
            Cipher aes = Cipher.getInstance("AES/GCM/NoPadding");
            aes.init(Cipher.DECRYPT_MODE, new SecretKeySpec(rsa.doFinal(wrapped), "AES"), new GCMParameterSpec(128, nonce));
            return aes.doFinal(blob, in.position(), in.remaining());
        } catch (java.nio.BufferUnderflowException e) {
            throw new GeneralSecurityException("the update is cut short", e);
        }
    }

    /** Copies a file and answers its SHA-256, or null when the source does not have it. */
    private static String copy(Source source, String name, File to) throws IOException {
        try (InputStream in = source.open(name)) {
            if (in == null) return null;
            File folder = to.getParentFile();
            if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("cannot make a folder");
            try (OutputStream out = new FileOutputStream(to)) {
                return hash(in, out);
            }
        }
    }

    private static String hashOf(File file) throws IOException {
        if (!file.isFile()) return null;
        try (InputStream in = new FileInputStream(file)) {
            return hash(in, null);
        }
    }

    private static String hash(InputStream in, OutputStream out) throws IOException {
        try {
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[65536];
            for (int n; (n = in.read(buffer)) > 0; ) {
                sha.update(buffer, 0, n);
                if (out != null) out.write(buffer, 0, n);
            }
            StringBuilder text = new StringBuilder();
            for (byte b : sha.digest()) text.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
            return text.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IOException(e);
        }
    }

    private static void keepOnly(Set<String> wanted, File dir) throws IOException {
        File[] inside = dir.listFiles();
        if (inside == null) return;
        for (File f : inside) {
            if (f.isDirectory()) keepOnly(wanted, f);
            else if (!wanted.contains(f.getCanonicalPath())) f.delete();
        }
    }

    private void clean() {
        File[] files = root.listFiles(File::isDirectory);
        if (files == null) return;
        for (File f : files) {
            String id = f.getName();
            if (!id.equals(get("current")) && !id.equals(get("previous")) && !id.equals(get("next")) && !id.equals(PART)) delete(f);
        }
    }

    private static void delete(File file) {
        File[] inside = file.listFiles();
        if (inside != null) for (File f : inside) delete(f);
        file.delete();
    }

    private boolean isReady() {
        return !get("ready").isEmpty();
    }

    private File folder(String id) {
        return id.isEmpty() ? null : new File(root, id);
    }

    private String get(String key) {
        return state.getProperty(key, "");
    }

    private void set(String key, String value) {
        state.setProperty(key, value);
    }

    private void write() throws IOException {
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("cannot make " + root);
        File part = new File(root, "state.part");
        try (OutputStream out = new FileOutputStream(part)) {
            state.store(out, null);
        }
        if (!part.renameTo(stateFile)) throw new IOException("cannot write the state");
    }
}
