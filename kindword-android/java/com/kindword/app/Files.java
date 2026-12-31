package com.kindword.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;

/** Lets the PDF reader or another app read one file that the person chose to open. Files are deleted at the next start. */
public class Files extends ContentProvider {
    private static File folder(Context context) {
        File folder = new File(context.getCacheDir(), "opened");
        folder.mkdirs();
        return folder;
    }

    static void clear(Context context) {
        File[] files = folder(context).listFiles();
        if (files != null) for (File file : files) file.delete();
    }

    static Uri save(Context context, String name, String ending, byte[] data) throws IOException {
        String safe = name.replaceAll("[^\\p{L}\\p{N} ._-]", "_").replaceAll("^\\.+", "");
        if (safe.toLowerCase().endsWith(ending)) safe = safe.substring(0, safe.length() - ending.length());
        safe = safe.substring(0, Math.min(60, safe.length())) + ending;
        try (FileOutputStream out = new FileOutputStream(new File(folder(context), safe))) {
            out.write(data);
        }
        return new Uri.Builder().scheme("content").authority(context.getPackageName() + ".files").appendPath(safe).build();
    }

    private File find(Uri uri) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        if (name == null || name.contains("/") || name.startsWith(".")) throw new FileNotFoundException();
        File file = new File(folder(getContext()), name);
        if (!file.isFile()) throw new FileNotFoundException();
        return file;
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(find(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri uri) {
        return String.valueOf(uri.getLastPathSegment()).endsWith(".pdf") ? "application/pdf" : "text/csv";
    }

    @Override
    public Cursor query(Uri uri, String[] columns, String where, String[] args, String order) {
        MatrixCursor cursor = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        try {
            File file = find(uri);
            cursor.addRow(new Object[] {file.getName(), file.length()});
        } catch (FileNotFoundException e) {
            // An empty answer means there is no such file.
        }
        return cursor;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri uri, String where, String[] args) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int update(Uri uri, ContentValues values, String where, String[] args) {
        throw new UnsupportedOperationException();
    }
}
