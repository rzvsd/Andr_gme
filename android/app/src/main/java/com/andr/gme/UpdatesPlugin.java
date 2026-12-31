package com.andr.gme;

import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Fetches new versions of the game for src/platform/updates.js. Off (no key) in every app but the owner's. */
@CapacitorPlugin(name = "Updates")
public class UpdatesPlugin extends Plugin {
    static final boolean ON = !BuildConfig.UPDATE_KEY.isEmpty();
    private static final int MAX_BYTES = 40 * 1024 * 1024;
    private static WebUpdate store;

    // One for the whole app, never shut down: when Android makes the activity anew during a download, the next check waits
    // for that download and finds it done. Two at once would spoil each other's files.
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor();

    /** Reads the state once for the whole app: the activity asks at the start, the plugin later. */
    static synchronized WebUpdate store(android.content.Context context) {
        if (store == null) store = new WebUpdate(new File(context.getFilesDir(), "updates"));
        return store;
    }

    static long installedAt(android.content.Context context) {
        try {
            return context.getPackageManager().getPackageInfo(context.getPackageName(), 0).lastUpdateTime;
        } catch (android.content.pm.PackageManager.NameNotFoundException e) {
            return 0;
        }
    }

    /** { build }: the version that runs. Answers { state }: "off", "none", "waiting" or "app" (it needs a new app, by USB). */
    @PluginMethod
    public void check(PluginCall call) {
        long running = call.getData().optLong("build"); // call.getLong answers nothing for a number that fits an int
        if (!ON || running <= 0) {
            answer(call, "off");
            return;
        }
        WORKER.execute(() -> {
            try {
                WebUpdate updates = store(getContext());
                String page = BuildConfig.UPDATE_URL;
                JSONObject latest = new JSONObject(new String(get(page + "owner.json?" + System.currentTimeMillis()), StandardCharsets.UTF_8));
                long build = latest.getLong("build");
                if (updates.wants(build, running)) {
                    if (latest.getInt("app") > BuildConfig.APP_SHELL) {
                        answer(call, "app");
                        return;
                    }
                    PrivateKey key = KeyFactory.getInstance("RSA")
                        .generatePrivate(new PKCS8EncodedKeySpec(Base64.decode(BuildConfig.UPDATE_KEY, Base64.DEFAULT)));
                    String index = new String(WebUpdate.decrypt(get(page + "owner.bin?" + build), key), StandardCharsets.UTF_8);
                    updates.install(build, index, this::inApp, (hash) -> {
                        try {
                            return new ByteArrayInputStream(WebUpdate.decrypt(get(page + "files/" + hash + ".bin?" + build), key));
                        } catch (GeneralSecurityException e) {
                            throw new IOException(e);
                        }
                    });
                }
                answer(call, updates.waiting() ? "waiting" : "none");
            } catch (Exception | OutOfMemoryError e) {
                call.reject(String.valueOf(e.getMessage())); // no internet, or half of a page being published: the next check
            }
        });
    }

    @PluginMethod
    public void ready(PluginCall call) {
        try {
            if (ON) store(getContext()).ready();
            call.resolve();
        } catch (IOException e) {
            call.reject(e.getMessage());
        }
    }

    /** Opens the waiting version now. */
    @PluginMethod
    public void restart(PluginCall call) {
        try {
            File dir = store(getContext()).start(installedAt(getContext()));
            call.resolve();
            if (dir != null) getActivity().runOnUiThread(() -> getBridge().setServerBasePath(dir.getPath()));
        } catch (IOException e) {
            call.reject(e.getMessage());
        }
    }

    private InputStream inApp(String path) {
        try {
            return getContext().getAssets().open("public/" + path);
        } catch (IOException e) {
            return null; // not in the app
        }
    }

    private static void answer(PluginCall call, String state) {
        call.resolve(new JSObject().put("state", state));
    }

    private static byte[] get(String url) throws IOException {
        HttpURLConnection http = (HttpURLConnection) new URL(url).openConnection();
        try {
            http.setConnectTimeout(15000);
            http.setReadTimeout(30000);
            http.setUseCaches(false);
            if (http.getResponseCode() != 200) throw new IOException("HTTP " + http.getResponseCode());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[65536];
            try (InputStream in = http.getInputStream()) {
                for (int n; (n = in.read(buffer)) > 0; ) {
                    out.write(buffer, 0, n);
                    if (out.size() > MAX_BYTES) throw new IOException("the update is too large");
                }
            }
            return out.toByteArray();
        } finally {
            http.disconnect();
        }
    }
}
