package com.cuoyobe.fanfan;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** No filesystem input from callers. Only the verified update has a grantable URI. */
public final class UpdateFile extends ContentProvider {
    static final Uri URI = Uri.parse("content://com.cuoyobe.fanfan.update/fanfan.apk");
    static final String TYPE = "application/vnd.android.package-archive";
    @Override public boolean onCreate() { return true; }
    private File file() { return new File(getContext().getCacheDir(), "verified.apk"); }
    @Override public String getType(Uri uri) { return URI.equals(uri) ? TYPE : null; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!URI.equals(uri) || !"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri, String[] cols, String selection, String[] args, String order) {
        if (!URI.equals(uri)) return null;
        if (cols == null) cols = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor cursor = new MatrixCursor(cols);
        MatrixCursor.RowBuilder row = cursor.newRow();
        for (String col : cols) {
            if (OpenableColumns.DISPLAY_NAME.equals(col)) row.add("fanfan.apk");
            else if (OpenableColumns.SIZE.equals(col)) row.add(file().length());
            else row.add(null);
        }
        return cursor;
    }
    @Override public Uri insert(Uri u, ContentValues v) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri u, String s, String[] args) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri u, ContentValues v, String s, String[] args) { throw new UnsupportedOperationException(); }
}
