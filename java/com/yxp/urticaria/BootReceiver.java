package com.yxp.urticaria;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        SharedPreferences sp = ReminderScheduler.sp(context);
        String json = sp.getString("reminders", "[]");
        ReminderScheduler.ensureChannel(context);
        ReminderScheduler.apply(context, json, true);
        BackupManager.schedule(context);
    }
}
