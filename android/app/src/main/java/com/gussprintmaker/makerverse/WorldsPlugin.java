package com.gussprintmaker.makerverse;

import android.util.AtomicFile;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Guarda uma cópia de cada mundo em files/mundos. Só essa pasta entra no backup
 * do Android (res/xml/backup_rules.xml e data_extraction_rules.xml).
 */
@CapacitorPlugin(name = "Worlds")
public class WorldsPlugin extends Plugin {

    private static final int WORLDS = 3;

    private AtomicFile file(int slot) {
        return new AtomicFile(new File(new File(getContext().getFilesDir(), "mundos"), "mundo-" + (slot + 1) + ".json"));
    }

    private int slot(PluginCall call) {
        int slot = call.getInt("slot", -1);
        return slot < WORLDS ? slot : -1;
    }

    @PluginMethod
    public void write(PluginCall call) {
        int slot = slot(call);
        String text = call.getString("text");
        if (slot < 0 || text == null) {
            call.reject("Informe slot e text");
            return;
        }
        // AtomicFile mantém a versão anterior se a gravação for interrompida.
        AtomicFile target = file(slot);
        FileOutputStream out = null;
        try {
            target.getBaseFile().getParentFile().mkdirs();
            out = target.startWrite();
            out.write(text.getBytes(StandardCharsets.UTF_8));
            target.finishWrite(out);
            call.resolve();
        } catch (IOException e) {
            if (out != null) target.failWrite(out);
            call.reject("Falha ao gravar o mundo");
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        JSArray worlds = new JSArray();
        for (int slot = 0; slot < WORLDS; slot++) {
            try {
                JSObject world = new JSObject();
                world.put("slot", slot);
                world.put("text", new String(file(slot).readFully(), StandardCharsets.UTF_8));
                worlds.put(world);
            } catch (IOException e) {
                // Espaço vazio.
            }
        }
        JSObject answer = new JSObject();
        answer.put("worlds", worlds);
        call.resolve(answer);
    }

    @PluginMethod
    public void remove(PluginCall call) {
        int slot = slot(call);
        if (slot < 0) {
            call.reject("Informe slot");
            return;
        }
        file(slot).delete();
        call.resolve();
    }
}
