package com.andr.gme;

import android.os.Bundle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.ServerPath;
import java.io.File;
import java.io.IOException;

public class MainActivity extends BridgeActivity {
    // Back is handled in the web layer by the @capacitor/app backButton listener (src/platform/back.js).

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(UpdatesPlugin.class);
        if (UpdatesPlugin.ON) {
            showDownloadedGame();
        }
        super.onCreate(savedInstanceState);
        hideSystemBars();
    }

    // The owner's phone (docs/PHONE_UPDATES.md): the newest downloaded version, else the game inside the app.
    private void showDownloadedGame() {
        try {
            File dir = UpdatesPlugin.store(this).start(UpdatesPlugin.installedAt(this));
            if (dir != null) {
                bridgeBuilder.setServerPath(new ServerPath(ServerPath.PathType.BASE_PATH, dir.getPath()));
            }
        } catch (IOException e) {
            // No room or no access: the game inside the app.
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        hideSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
        }
    }

    private void hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setSystemBarsBehavior(
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }
}
