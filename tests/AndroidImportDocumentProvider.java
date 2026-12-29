package com.sakura.planner;
import android.content.*;import android.database.*;import android.net.Uri;import android.os.*;import java.io.*;import org.json.*;
/** Test-only document source. Never shipped in the Sakura APK. */
public class AndroidImportDocumentProvider extends ContentProvider {
 public boolean onCreate(){return true;}
 String payload()throws Exception{return new JSONObject().put("format","sakura-plans").put("version",2).put("collection_id","picker-collection").put("collection_name","Picker collection").put("timezone","UTC").put("plans",new JSONArray().put(new JSONObject().put("entry_id","from-file").put("type","date_only").put("title","Picked JSON plan").put("date",java.time.LocalDate.now(java.time.ZoneOffset.UTC).plusDays(2).toString()).put("reminders",new JSONArray().put(new JSONObject().put("when","at").put("value",0).put("unit","seconds")))).put(new JSONObject().put("entry_id","file-timer").put("type","timer").put("title","Picked timer").put("timer",new JSONObject().put("mode","duration").put("value",10).put("unit","minutes")))).toString();}
 public Cursor query(Uri uri,String[] projection,String selection,String[] args,String sort){MatrixCursor cursor=new MatrixCursor(new String[]{"_display_name","_size"});try{cursor.addRow(new Object[]{uri.getLastPathSegment(),payload().getBytes("UTF-8").length});}catch(Exception e){throw new IllegalStateException(e);}return cursor;}
 public String getType(Uri uri){return "application/json";}
 public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{try{File f=new File(getContext().getCacheDir(),"import-fixture.json");try(FileOutputStream out=new FileOutputStream(f)){out.write(payload().getBytes("UTF-8"));}return ParcelFileDescriptor.open(f,ParcelFileDescriptor.MODE_READ_ONLY);}catch(Exception e){throw new FileNotFoundException(e.getMessage());}}
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
}
