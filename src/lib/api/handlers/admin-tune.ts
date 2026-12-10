import { NextRequest, NextResponse } from 'next/server';
import { del, put } from '@vercel/blob';
import { requireAdminApi } from '@/lib/require-admin-api';
import {
  cleanPracticeTips,
  fileExtension,
  isTuneId,
  practiceTipsError,
  validateScoreFile,
  validateSheetMusicFile,
} from '@/lib/tune-files';
import { loadTunesDocument, saveTunesDocument } from '@/lib/tunes-store';
import { youtubeEmbed } from '@/lib/youtube';

function readUpload(value: FormDataEntryValue | null): File | null {
  if (!(value instanceof File) || value.size <= 0) return null;
  return value;
}

/** Old uploads are only deleted when they live in this site's Blob store. */
function isBlobUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).hostname.endsWith('.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

async function deleteOldUploads(urls: unknown[]) {
  const blobUrls = urls.filter(isBlobUrl);
  if (blobUrls.length === 0) return;
  try {
    await del(blobUrls);
  } catch (error) {
    console.error('Could not delete replaced tune files:', error instanceof Error ? error.message : String(error));
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const tunesData = await loadTunesDocument();
    const removed = tunesData.tunes.find((tune) => tune.id === id);
    if (!removed) {
      return NextResponse.json({ message: 'That tune could not be found.' }, { status: 404 });
    }
    const updated = {
      ...tunesData,
      tunes: tunesData.tunes.filter((tune) => tune.id !== id),
    };
    await saveTunesDocument(updated);
    await deleteOldUploads([removed.museScorePath, removed.sheetMusicPath]);
    return NextResponse.json({ message: 'Tune deleted successfully', id }, { status: 200 });
  } catch (error) {
    console.error('Error deleting tune:', error);
    return NextResponse.json(
      { message: 'Failed to delete tune', error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    if (!isTuneId(id)) {
      return NextResponse.json({ message: 'That tune could not be found.' }, { status: 404 });
    }

    const formData = await request.formData();
    if (!formData.has('practiceTips')) {
      return NextResponse.json({ message: 'Practice tips are missing.' }, { status: 400 });
    }
    const practiceTips = cleanPracticeTips(String(formData.get('practiceTips') ?? ''));
    const tipsError = practiceTipsError(practiceTips);
    if (tipsError) return NextResponse.json({ message: tipsError }, { status: 400 });

    const textField = (name: string) => (formData.has(name) ? String(formData.get(name) ?? '').trim() : null);
    const title = textField('title');
    if (title !== null && !title) {
      return NextResponse.json({ message: 'Enter a title.' }, { status: 400 });
    }
    const details: Record<string, string> = {};
    for (const name of ['title', 'type', 'key', 'composer', 'difficulty', 'description']) {
      const value = textField(name);
      if (value === null) continue;
      if (value.length > 2000) {
        return NextResponse.json({ message: `${name[0].toUpperCase()}${name.slice(1)} is too long.` }, { status: 400 });
      }
      details[name] = value;
    }
    const tagsText = textField('tags');
    const tags =
      tagsText === null
        ? null
        : tagsText
            .split(',')
            .map((tag) => tag.trim().toLowerCase())
            .filter((tag) => tag.length > 0)
            .slice(0, 30);

    const hasYoutube = formData.has('youtubeId');
    const youtubeId = String(formData.get('youtubeId') ?? '').trim();
    if (youtubeId && (youtubeId.length > 300 || !youtubeEmbed(youtubeId))) {
      return NextResponse.json({ message: 'Enter a valid YouTube link or video ID.' }, { status: 400 });
    }

    const score = readUpload(formData.get('score'));
    if (score) {
      const scoreError = validateScoreFile(score);
      if (scoreError) return NextResponse.json({ message: scoreError }, { status: 400 });
    }
    const pdf = readUpload(formData.get('pdf'));
    if (pdf) {
      const pdfError = validateSheetMusicFile(pdf);
      if (pdfError) return NextResponse.json({ message: pdfError }, { status: 400 });
    }
    const removeScore = !score && formData.get('removeScore') === '1';
    const removePdf = !pdf && formData.get('removePdf') === '1';

    const tunesData = await loadTunesDocument();
    const index = tunesData.tunes.findIndex((tune) => tune.id === id);
    if (index < 0) {
      return NextResponse.json({ message: 'That tune could not be found.' }, { status: 404 });
    }

    const previous = tunesData.tunes[index];
    const next: Record<string, unknown> = { ...previous, id };
    const replaced: unknown[] = [];
    // The id stays the same when the title changes, so shared tune links keep working.
    Object.assign(next, details);
    if (tags) next.tags = tags;
    if (practiceTips) next.practiceTips = practiceTips;
    else delete next.practiceTips;
    if (hasYoutube) next.youtubeId = youtubeId;

    // A random suffix gives each upload a new URL, so browsers and the CDN never show the old file.
    if (score) {
      const extension = fileExtension(score.name);
      const blob = await put(`${id}${extension}`, score, {
        access: 'public',
        addRandomSuffix: true,
      });
      next.museScorePath = blob.url;
      replaced.push(previous.museScorePath);
    } else if (removeScore) {
      delete next.museScorePath;
      replaced.push(previous.museScorePath);
    }

    if (pdf) {
      const blob = await put(`${id}.pdf`, pdf, {
        access: 'public',
        addRandomSuffix: true,
      });
      next.sheetMusicPath = blob.url;
      replaced.push(previous.sheetMusicPath);
    } else if (removePdf) {
      next.sheetMusicPath = '';
      replaced.push(previous.sheetMusicPath);
    }

    const tunes = [...tunesData.tunes];
    tunes[index] = next as (typeof tunes)[number];
    await saveTunesDocument({ ...tunesData, tunes });
    await deleteOldUploads(replaced.filter((url) => url !== next.museScorePath && url !== next.sheetMusicPath));
    return NextResponse.json({ message: 'Tune updated successfully', tune: next }, { status: 200 });
  } catch (error) {
    console.error('Error updating tune:', error);
    return NextResponse.json(
      { message: 'Failed to update tune', error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
