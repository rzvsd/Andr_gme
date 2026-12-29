package com.andr.gme;

import static org.junit.Assert.*;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.PrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** The downloaded versions of the game. update/ was made by scripts/pack-owner.mjs, for a key used only here. */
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
        String index = new String(WebUpdate.decrypt(resource("/update/owner.bin"), key()), StandardCharsets.UTF_8);
        open().start(APP);
        open().install(5, index, NOTHING, (hash) -> {
            try {
                return new ByteArrayInputStream(WebUpdate.decrypt(resource("/update/files/" + hash + ".bin"), key()));
            } catch (Exception e) {
                throw new IOException(e);
            }
        });
        File dir = open().start(APP);
        assertEquals("5", dir.getName());
        assertTrue(new File(dir, "assets/a.js").isFile());
    }

    @Test
    public void refusesAChangedOrCutUpdate() throws Exception {
        byte[] blob = resource("/update/owner.bin");
        byte[] changed = blob.clone();
        changed[changed.length - 20] ^= 1;
        assertThrows(GeneralSecurityException.class, () -> WebUpdate.decrypt(changed, key()));
        assertThrows(GeneralSecurityException.class, () -> WebUpdate.decrypt(Arrays.copyOf(blob, 100), key()));
        assertThrows(GeneralSecurityException.class, () -> WebUpdate.decrypt("<html>404</html>".getBytes(StandardCharsets.UTF_8), key()));
    }

    @Test
    public void showsANewVersionFromTheNextStartOn() throws Exception {
        assertEquals("app", shown());
        open().install(5, index("index.html"), NOTHING, PAGE);
        assertTrue(open().waiting());
        assertEquals("5", shown());
        open().ready();
        assertEquals("5", shown());
        assertFalse(open().waiting());
    }

    @Test
    public void goesBackWhenANewVersionNeverRuns() throws Exception {
        shown();
        open().install(5, index("index.html"), NOTHING, PAGE);
        assertEquals("5", shown());
        open().ready();
        open().install(6, index("index.html"), NOTHING, PAGE);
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
        open().install(5, index("index.html"), NOTHING, PAGE);
        assertEquals("5", shown());
        assertEquals("app", shown());
        open().install(6, index("index.html"), NOTHING, PAGE);
        assertEquals("6", shown());
    }

    @Test
    public void wantsOnlyNewerVersions() throws Exception {
        WebUpdate updates = open();
        assertFalse(updates.wants(5, 5));
        assertFalse(updates.wants(4, 5));
        assertTrue(updates.wants(6, 5));
        updates.install(6, index("index.html"), NOTHING, PAGE);
        assertFalse(updates.wants(6, 5));
    }

    @Test
    public void aNewAppStartsWithItsOwnGame() throws Exception {
        shown();
        open().install(5, index("index.html"), NOTHING, PAGE);
        assertEquals("5", shown());
        open().ready();
        assertNull(open().start(APP + 1));
        assertFalse(new File(root, "5").exists());
    }

    @Test
    public void refusesABadPackage() throws Exception {
        shown();
        assertThrows(IOException.class, () -> open().install(5, index("readme.txt"), NOTHING, PAGE));
        assertThrows(IOException.class, () -> open().install(5, index("index.html", "../../evil.txt"), NOTHING, PAGE));
        assertFalse(new File(temp.getRoot(), "evil.txt").exists());
        assertEquals("app", shown());
    }

    @Test
    public void downloadsOnlyWhatChanged() throws Exception {
        shown();
        open().install(5, index("index.html", "film/1.mp4"), NOTHING, PAGE);
        shown();
        open().ready();
        List<String> asked = new ArrayList<>();
        open().install(6, index("index.html", "film/1.mp4", "film/2.mp4", "in-app.mp4"),
            (path) -> path.equals("in-app.mp4") ? PAGE.open(hash(path)) : null,
            (hash) -> {
                asked.add(hash);
                return PAGE.open(hash);
            });
        assertEquals(Arrays.asList(hash("film/2.mp4")), asked);
        assertEquals("6", shown());
        assertTrue(new File(root, "6/film/1.mp4").isFile());
    }

    @Test
    public void goesOnAfterABrokenDownload() throws Exception {
        shown();
        assertThrows(IOException.class, () -> open().install(5, index("a.js", "index.html"), NOTHING, (hash) -> {
            if (hash.equals(hash("index.html"))) throw new IOException("no internet");
            return PAGE.open(hash);
        }));
        assertEquals("app", shown()); // a start in between keeps what came
        List<String> asked = new ArrayList<>();
        open().install(6, index("a.js", "index.html"), NOTHING, (hash) -> {
            asked.add(hash);
            return PAGE.open(hash);
        });
        assertEquals(Arrays.asList(hash("index.html")), asked);
        assertEquals("6", shown());
    }

    @Test
    public void refusesAFileThatIsNotTheListedOne() throws Exception {
        shown();
        assertThrows(IOException.class, () -> open().install(5, index("index.html"), NOTHING, (hash) -> new ByteArrayInputStream(new byte[9])));
        assertThrows(IOException.class, () -> open().install(5, index("index.html"), NOTHING, NOTHING));
        assertEquals("app", shown());
    }

    // The test files hold their own path. The page has them all, by hash.
    private static final Map<String, String> PATHS = new HashMap<>();
    private static final WebUpdate.Source NOTHING = (name) -> null;
    private static final WebUpdate.Source PAGE = (hash) -> new ByteArrayInputStream(PATHS.get(hash).getBytes(StandardCharsets.UTF_8));

    private static String index(String... paths) {
        StringBuilder lines = new StringBuilder();
        for (String path : paths) lines.append(hash(path)).append(' ').append(path).append('\n');
        return lines.toString();
    }

    private static String hash(String path) {
        try {
            byte[] sum = MessageDigest.getInstance("SHA-256").digest(path.getBytes(StandardCharsets.UTF_8));
            String hash = String.format("%064x", new BigInteger(1, sum));
            PATHS.put(hash, path);
            return hash;
        } catch (NoSuchAlgorithmException e) {
            throw new AssertionError(e);
        }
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
