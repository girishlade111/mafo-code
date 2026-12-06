import JSZip from 'jszip';
import type { ImportAssetCandidate, ImportCandidate, ImportResult } from '@/types';
import {
  classifyProjectAsset,
  normalizeProjectPath,
  projectBasename,
} from '@/services/project/project-paths';
import {
  ZIP_LIMITS,
  ZipImportError,
  classifyExtension,
  isIgnoredArchivePath,
  isUnsafeArchivePath,
  decodeSource,
  looksBinary,
  finalizeImport,
  maxBytesForAssetCategory,
  validateAssetSignature,
  deriveProjectNameFromArchive,
} from './source-import';

export {
  ZIP_LIMITS,
  ZipImportError,
  classifyExtension,
  isIgnoredArchivePath,
  isUnsafeArchivePath,
} from './source-import';

function readBounded(entry: JSZip.JSZipObject, limit: number, signal?: AbortSignal): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    // JSZip 3.10.1 implements internalStream but omits it from JSZipObject's declarations.
    const stream = (entry as JSZip.JSZipObject & {
      internalStream(type: 'uint8array'): JSZip.JSZipStreamHelper<Uint8Array>;
    }).internalStream('uint8array');
    const chunks: Uint8Array[] = [];
    let length = 0;
    const abort = () => {
      stream.pause();
      chunks.length = 0;
      reject(new ZipImportError('Import canceled.'));
    };
    signal?.addEventListener('abort', abort, { once: true });
    stream.on('data', (chunk) => {
      length += chunk.length;
      if (length > limit) {
        stream.pause();
        chunks.length = 0;
        signal?.removeEventListener('abort', abort);
        reject(new ZipImportError(`${entry.name} exceeds the archive extraction or per-file size limit.`));
        return;
      }
      chunks.push(chunk);
    }).on('error', (error) => {
      signal?.removeEventListener('abort', abort);
      reject(error);
    }).on('end', () => {
      signal?.removeEventListener('abort', abort);
      const bytes = new Uint8Array(length);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
      resolve(bytes);
    });
    if (signal?.aborted) abort();
    else stream.resume();
  });
}

export async function parseProjectZip(file: File, signal?: AbortSignal): Promise<ImportResult> {
  if (file.size > ZIP_LIMITS.maxCompressedBytes) {
    throw new ZipImportError(
      `Archive is too large. The maximum compressed size is ${Math.round(
        ZIP_LIMITS.maxCompressedBytes / (1024 * 1024),
      )} MB.`,
    );
  }

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new ZipImportError('The file is not a valid ZIP archive.');
  }

  const entries = Object.values(zip.files);
  if (entries.length > ZIP_LIMITS.maxEntries) {
    throw new ZipImportError(
      `Archive contains ${entries.length} entries. The maximum is ${ZIP_LIMITS.maxEntries}.`,
    );
  }

  const warnings: string[] = [];
  const candidates: ImportCandidate[] = [];
  const assetCandidates: ImportAssetCandidate[] = [];
  const seenPaths = new Set<string>();
  let ignoredCount = 0;
  let totalBytes = 0;
  let unsafeCount = 0;
  let binaryCount = 0;
  let invalidAssetCount = 0;
  let duplicateCount = 0;

  for (const entry of entries) {
    signal?.throwIfAborted();
    if (entry.dir) continue;
    const rawPath = entry.name.replace(/\\/g, '/');
    if (isUnsafeArchivePath(entry.unsafeOriginalName ?? rawPath)) {
      unsafeCount += 1;
      continue;
    }
    if (isIgnoredArchivePath(rawPath)) {
      ignoredCount += 1;
      continue;
    }
    let path: string;
    try {
      path = normalizeProjectPath(rawPath);
    } catch {
      unsafeCount += 1;
      continue;
    }
    const language = classifyExtension(path);
    const assetSpec = language ? null : classifyProjectAsset(path);
    if (!language && !assetSpec) {
      ignoredCount += 1;
      continue;
    }
    if (seenPaths.has(path)) {
      duplicateCount += 1;
      ignoredCount += 1;
      continue;
    }

    const perFileLimit = language
      ? ZIP_LIMITS.maxSourceFileBytes
      : maxBytesForAssetCategory(assetSpec!.category);

    try {
      const remainingBudget = ZIP_LIMITS.maxDecompressedBytes - totalBytes;
      if (remainingBudget <= 0) {
        throw new ZipImportError(
          `Archive expands beyond the ${Math.round(
            ZIP_LIMITS.maxDecompressedBytes / (1024 * 1024),
          )} MB safety limit.`,
        );
      }
      const bytes = await readBounded(
        entry,
        Math.min(perFileLimit, remainingBudget),
        signal,
      );
      totalBytes += bytes.byteLength;
      if (totalBytes > ZIP_LIMITS.maxDecompressedBytes) {
        throw new ZipImportError(
          `Archive expands beyond the ${Math.round(
            ZIP_LIMITS.maxDecompressedBytes / (1024 * 1024),
          )} MB safety limit.`,
        );
      }

      if (language) {
        if (bytes.byteLength > ZIP_LIMITS.maxSourceFileBytes) {
          warnings.push(`${path} was skipped because it exceeds the per-file size limit.`);
          ignoredCount += 1;
          continue;
        }
        const content = decodeSource(bytes);
        if (looksBinary(content)) {
          binaryCount += 1;
          ignoredCount += 1;
          continue;
        }
        seenPaths.add(path);
        candidates.push({
          path,
          name: projectBasename(path),
          content,
          language,
          size: bytes.byteLength,
          origin: 'zip',
        });
      } else if (assetSpec) {
        if (!validateAssetSignature(bytes, path)) {
          invalidAssetCount += 1;
          ignoredCount += 1;
          continue;
        }
        seenPaths.add(path);
        const blob = new Blob([bytes], { type: assetSpec.mimeType });
        assetCandidates.push({
          path,
          name: projectBasename(path),
          category: assetSpec.category,
          mimeType: assetSpec.mimeType,
          byteSize: bytes.byteLength,
          blob,
          origin: 'zip',
        });
      }
    } catch (error) {
      if (error instanceof ZipImportError) throw error;
      signal?.throwIfAborted();
      if (language) {
        throw new ZipImportError(`${path} could not be read as UTF-8 source.`);
      }
      throw new ZipImportError(`${path} could not be extracted from the ZIP archive.`);
    }
  }

  if (unsafeCount > 0) {
    warnings.push(`${unsafeCount} archive ${unsafeCount === 1 ? 'entry was' : 'entries were'} ignored because the path was unsafe.`);
  }
  if (duplicateCount > 0) {
    warnings.push(`${duplicateCount} duplicate normalized archive ${duplicateCount === 1 ? 'path was' : 'paths were'} skipped.`);
  }
  if (binaryCount > 0) {
    warnings.push(`${binaryCount} file${binaryCount === 1 ? '' : 's'} with a source extension contained binary data and ${binaryCount === 1 ? 'was' : 'were'} ignored.`);
  }
  if (invalidAssetCount > 0) {
    warnings.push(`${invalidAssetCount} asset file${invalidAssetCount === 1 ? '' : 's'} failed signature validation and ${invalidAssetCount === 1 ? 'was' : 'were'} skipped.`);
  }

  return finalizeImport(
    candidates,
    assetCandidates,
    warnings,
    ignoredCount,
    file.name,
    deriveProjectNameFromArchive(file.name),
  );
}
