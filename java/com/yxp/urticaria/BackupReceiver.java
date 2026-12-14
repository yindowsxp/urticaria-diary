package com.yxp.urticaria;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BackupReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        final Context application = context.getApplicationContext() == null
                ? context : context.getApplicationContext();
        final PendingResult pending = goAsync();
        Thread worker = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    BackupManager.runNow(application);
                } catch (Exception ignored) {
                } finally {
                    try {
                        BackupManager.schedule(application);
                    } finally {
                        pending.finish();
                    }
                }
            }
        }, "urticaria-auto-backup");
        try {
            worker.start();
        } catch (RuntimeException e) {
            BackupManager.schedule(application);
            pending.finish();
        }
    }
}
