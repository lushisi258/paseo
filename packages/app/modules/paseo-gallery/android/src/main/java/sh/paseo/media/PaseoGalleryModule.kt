package sh.paseo.media

import android.content.ContentValues
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Environment
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.Locale

class PaseoGalleryModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PaseoGallery")

    AsyncFunction("saveFile") { uri: String, fileName: String?, suppliedType: String? ->
      val context = requireNotNull(appContext.reactContext)
      val source = File(requireNotNull(Uri.parse(uri).path)).canonicalFile
      require(source.toPath().startsWith(context.cacheDir.canonicalFile.toPath()))
      val types = MimeTypeMap.getSingleton()
      val extension = (fileName ?: source.name).substringAfterLast('.', "").lowercase(Locale.ROOT)
      val typeFromName = types.getMimeTypeFromExtension(extension)
      val mime = when {
        fileName == null -> {
          // An image preview can be an extensionless entry in the image loader's disk cache.
          val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
          BitmapFactory.decodeFile(source.path, bounds)
          bounds.outMimeType ?: suppliedType ?: typeFromName
        }
        suppliedType.isNullOrBlank() || suppliedType == "application/octet-stream" ->
          typeFromName
        else -> suppliedType
      }
      val (collection, directory) = when {
        mime?.startsWith("image/") == true ->
          MediaStore.Images.Media.EXTERNAL_CONTENT_URI to Environment.DIRECTORY_PICTURES
        mime?.startsWith("video/") == true ->
          MediaStore.Video.Media.EXTERNAL_CONTENT_URI to Environment.DIRECTORY_MOVIES
        else -> return@AsyncFunction false
      }
      val baseName = fileName?.substringAfterLast('/') ?: "Paseo-${System.currentTimeMillis()}"
      val mimeExtension = types.getExtensionFromMimeType(mime)
      val name = if (mimeExtension != null && (fileName == null || typeFromName != mime)) {
        "$baseName.$mimeExtension"
      } else {
        baseName
      }
      val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, name)
        put(MediaStore.MediaColumns.MIME_TYPE, mime)
        put(MediaStore.MediaColumns.RELATIVE_PATH, "$directory/Paseo")
        put(MediaStore.MediaColumns.IS_PENDING, 1)
      }
      val resolver = context.contentResolver
      val entry = checkNotNull(resolver.insert(collection, values))
      try {
        source.inputStream().use { input ->
          checkNotNull(resolver.openOutputStream(entry)).use { output -> input.copyTo(output) }
        }
        values.clear()
        values.put(MediaStore.MediaColumns.IS_PENDING, 0)
        check(resolver.update(entry, values, null, null) == 1)
      } catch (error: Exception) {
        resolver.delete(entry, null, null)
        throw error
      }
      true
    }
  }
}
