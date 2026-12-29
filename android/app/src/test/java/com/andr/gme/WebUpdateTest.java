package com.andr.gme;

import static org.junit.Assert.*;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Base64;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** The downloaded versions of the game. update.bin was made by scripts/pack-owner.mjs, for a key used only here. */
public class WebUpdateTest {
    private static final long APP = 1000; // when the app was installed

    @Rule
    public TemporaryFolder temp = new TemporaryFolder();

    private File root;

    @Before
    public void setUp() {
        root = new File(temp.getRoot(), "updates");
    }

    /** A new start of the app: the state is read again from the file. */
    private WebUpdate open() {
        return new WebUpdate(root);
    }

    private String shown() throws IOException {
        File dir = open().start(APP);
        return dir == null ? "app" : dir.getName();
    }

    @Test
    public void opensWhatThePackScriptLocked() throws Exception {
        byte[] zip = WebUpdate.decrypt(resource("/update.bin"), key());
        open().start(APP);
        open().install(5, zip);
        File dir = open().start(APP);
        assertEquals("5", dir.getName());
        assertTrue(new File(dir, "assets/a.js").isFile());
    }

    @Test
    public void refusesAChangedOrCutUpdate() throws Exception {
        byte[] blob = resource("/update.bin");
        byte[] changed = blob.clone();
        changed[changed.length - 20] ^= 1;
        assertThrows(GeneralSecurityException.class, () -> WebUpdate.decrypt(changed, key()));
        assertThrows(GeneralSecurityException.class, () -> WebUpdate.decrypt(java.util.Arrays.copyOf(blob, 100), key()));
        assertThrows(GeneralSecurityException.class, () -> WebUpdate.decrypt("<html>404</html>".getBytes(StandardCharsets.UTF_8), key()));
    }

    @Test
    public void showsANewVersionFromTheNextStartOn() throws Exception {
        assertEquals("app", shown());
        open().install(5, zip("index.html"));
        assertTrue(open().waiting());
        assertEquals("5", shown());
        open().ready();
        assertEquals("5", shown());
        assertFalse(open().waiting());
    }

    @Test
    public void goesBackWhenANewVersionNeverRuns() throws Exception {
        shown();
        open().install(5, zip("index.html"));
        assertEquals("5", shown());
        open().ready();
        open().install(6, zip("index.html"));
        assertEquals("6", shown()); // black screen: never ready
        assertEquals("5", shown());
        assertEquals("5", shown());
        assertFalse(open().wants(6, 5)); // not the broken one again
        assertTrue(open().wants(7, 5));
        assertFalse(new File(root, "6").exists());
    }

    @Test
    public void goesBackToTheAppWhenTheFirstOneFails() throws Exception {
        shown();
        open().install(5, zip("index.html"));
        assertEquals("5", shown());
        assertEquals("app", shown());
        open().install(6, zip("index.html"));
        assertEquals("6", shown());
    }

    @Test
    public void wantsOnlyNewerVersions() throws Exception {
        WebUpdate updates = open();
        assertFalse(updates.wants(5, 5));
        assertFalse(updates.wants(4, 5));
        assertTrue(updates.wants(6, 5));
        updates.install(6, zip("index.html"));
        assertFalse(updates.wants(6, 5));
    }

    @Test
    public void aNewAppStartsWithItsOwnGame() throws Exception {
        shown();
        open().install(5, zip("index.html"));
        assertEquals("5", shown());
        open().ready();
        assertNull(open().start(APP + 1));
        assertFalse(new File(root, "5").exists());
    }

    @Test
    public void refusesABadPackage() throws Exception {
        shown();
        assertThrows(IOException.class, () -> open().install(5, zip("readme.txt")));
        assertThrows(IOException.class, () -> open().install(5, zip("index.html", "../../evil.txt")));
        assertFalse(new File(temp.getRoot(), "evil.txt").exists());
        assertEquals("app", shown());
    }

    private static byte[] zip(String... names) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            for (String name : names) {
                zip.putNextEntry(new ZipEntry(name));
                zip.write('x');
            }
        }
        return out.toByteArray();
    }

    private static PrivateKey key() throws Exception {
        String text = new String(resource("/update-test-key.txt"), StandardCharsets.UTF_8).trim();
        return KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(text)));
    }

    private static byte[] resource(String name) throws IOException {
        try (InputStream in = WebUpdateTest.class.getResourceAsStream(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            for (int n; (n = in.read(buffer)) > 0; ) out.write(buffer, 0, n);
            return out.toByteArray();
        }
    }
}
