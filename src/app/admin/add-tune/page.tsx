'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminButton } from '@/components/admin/AdminButton';
import { TuneFilePicker, type CurrentTuneFile } from '@/components/admin/TuneFilePicker';
import { ArrowLeft, Plus } from 'lucide-react';
import {
  practiceTipsError,
  savedFileName,
  scoreDisplayWarning,
  validateScoreFile,
  validateSheetMusicFile,
} from '@/lib/tune-files';
import type { Tune } from '@/lib/tune-types';
import { youtubeEmbed } from '@/lib/youtube';

const SCORE_ACCEPT = '.mxl,.musicxml,.xml,.mscz';
const PDF_ACCEPT = '.pdf,application/pdf';
const SHEET_HELP =
  'Upload a MusicXML file (.mxl) to show the notes on the tune page with play-along. A PDF is optional: add one only if you want students to have a printable copy.';

function currentFile(path: string | null | undefined): CurrentTuneFile | null {
  if (!path) return null;
  const name = savedFileName(path);
  return name ? { name, href: path } : null;
}

const emptyDetails = {
  title: '',
  type: '',
  key: '',
  composer: '',
  difficulty: '',
  description: '',
  tags: '',
};

function detailsFromTune(tune: Tune | undefined) {
  if (!tune) return emptyDetails;
  return {
    title: tune.title ?? '',
    type: tune.type ?? '',
    key: tune.key ?? '',
    composer: tune.composer ?? '',
    difficulty: tune.difficulty ?? '',
    description: tune.description ?? '',
    tags: (tune.tags ?? []).join(', '),
  };
}

const inputClass =
  'w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500';

const emptyForm = {
  title: '',
  type: '',
  key: '',
  composer: '',
  difficulty: '',
  description: '',
  youtubeId: '',
  tags: '',
  practiceTips: '',
};

export default function AddTunePage() {
  const [formData, setFormData] = useState(emptyForm);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [scoreFile, setScoreFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [tunes, setTunes] = useState<Tune[]>([]);
  const [editId, setEditId] = useState('');
  const [editDetails, setEditDetails] = useState(emptyDetails);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editTips, setEditTips] = useState('');
  const [editYoutube, setEditYoutube] = useState('');
  const [editScore, setEditScore] = useState<File | null>(null);
  const [editPdf, setEditPdf] = useState<File | null>(null);
  const [removeScore, setRemoveScore] = useState(false);
  const [removePdf, setRemovePdf] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editMessage, setEditMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/tunes')
      .then((response) => response.json())
      .then((data: { tunes?: Tune[] }) => {
        if (!cancelled) setTunes(Array.isArray(data.tunes) ? data.tunes : []);
      })
      .catch(() => {
        if (!cancelled) setEditMessage({ type: 'error', text: 'The tune list could not be loaded.' });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage({ type: '', text: '' });
    if (pdfFile) {
      const pdfError = validateSheetMusicFile(pdfFile);
      if (pdfError) {
        setMessage({ type: 'error', text: pdfError });
        return;
      }
    }
    if (scoreFile) {
      const scoreError = validateScoreFile(scoreFile);
      if (scoreError) {
        setMessage({ type: 'error', text: scoreError });
        return;
      }
    }
    const tipsError = practiceTipsError(formData.practiceTips.trim());
    if (tipsError) {
      setMessage({ type: 'error', text: tipsError });
      return;
    }

    setIsSubmitting(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('title', formData.title);
      formDataToSend.append('type', formData.type);
      formDataToSend.append('key', formData.key);
      formDataToSend.append('composer', formData.composer);
      formDataToSend.append('difficulty', formData.difficulty);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('youtubeId', formData.youtubeId);
      formDataToSend.append('tags', formData.tags);
      formDataToSend.append('practiceTips', formData.practiceTips);
      if (pdfFile) formDataToSend.append('pdf', pdfFile);
      if (scoreFile) formDataToSend.append('score', scoreFile);

      const response = await fetch('/api/admin/tunes', {
        method: 'POST',
        body: formDataToSend,
      });
      const responseData = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Tune added successfully!' });
        setFormData(emptyForm);
        setPdfFile(null);
        setScoreFile(null);
      } else {
        setMessage({ type: 'error', text: responseData.message || responseData.error || 'Failed to add tune' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: `An error occurred: ${error instanceof Error ? error.message : String(error)}` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    setEditMessage({ type: '', text: '' });
    if (!editId) {
      setEditMessage({ type: 'error', text: 'Choose a tune to edit.' });
      return;
    }
    if (!editDetails.title.trim()) {
      setEditMessage({ type: 'error', text: 'Enter a title.' });
      return;
    }
    const tipsError = practiceTipsError(editTips.trim());
    if (tipsError) {
      setEditMessage({ type: 'error', text: tipsError });
      return;
    }
    const nextYoutube = editYoutube.trim();
    if (nextYoutube && !youtubeEmbed(nextYoutube)) {
      setEditMessage({ type: 'error', text: 'Enter a valid YouTube link or video ID.' });
      return;
    }
    if (editScore) {
      const scoreError = validateScoreFile(editScore);
      if (scoreError) {
        setEditMessage({ type: 'error', text: scoreError });
        return;
      }
    }
    if (editPdf) {
      const pdfError = validateSheetMusicFile(editPdf);
      if (pdfError) {
        setEditMessage({ type: 'error', text: pdfError });
        return;
      }
    }

    setEditSaving(true);
    try {
      const body = new FormData();
      for (const [field, value] of Object.entries(editDetails)) body.append(field, value);
      body.append('practiceTips', editTips);
      body.append('youtubeId', nextYoutube);
      if (editScore) body.append('score', editScore);
      if (editPdf) body.append('pdf', editPdf);
      if (removeScore) body.append('removeScore', '1');
      if (removePdf) body.append('removePdf', '1');
      const response = await fetch(`/api/admin/tunes/${editId}`, { method: 'PATCH', body });
      const responseData = await response.json();
      if (!response.ok) {
        setEditMessage({ type: 'error', text: responseData.message || responseData.error || 'Failed to update tune' });
        return;
      }
      setTunes((current) =>
        current.map((tune) =>
          tune.id === editId
            ? {
                ...tune,
                ...(responseData.tune ?? {}),
                practiceTips: editTips.trim(),
                youtubeId: nextYoutube,
                museScorePath: responseData.tune?.museScorePath || undefined,
                sheetMusicPath: responseData.tune?.sheetMusicPath || '',
              }
            : tune,
        ),
      );
      setEditScore(null);
      setEditPdf(null);
      setRemoveScore(false);
      setRemovePdf(false);
      if (responseData.tune) setEditDetails(detailsFromTune(responseData.tune as Tune));
      setEditMessage({ type: 'success', text: 'Tune updated.' });
    } catch (error) {
      setEditMessage({ type: 'error', text: `An error occurred: ${error instanceof Error ? error.message : String(error)}` });
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editId) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    setEditMessage({ type: '', text: '' });
    try {
      const response = await fetch(`/api/admin/tunes/${editId}`, { method: 'DELETE' });
      const responseData = await response.json().catch(() => ({}));
      if (!response.ok) {
        setEditMessage({ type: 'error', text: responseData.message || 'Failed to delete tune' });
        return;
      }
      const title = editDetails.title || 'The tune';
      setTunes((current) => current.filter((tune) => tune.id !== editId));
      selectTune('');
      setEditMessage({ type: 'success', text: `${title} was deleted.` });
    } catch (error) {
      setEditMessage({ type: 'error', text: `An error occurred: ${error instanceof Error ? error.message : String(error)}` });
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  function selectTune(nextId: string) {
    const selected = tunes.find((tune) => tune.id === nextId);
    setEditId(nextId);
    setEditDetails(detailsFromTune(selected));
    setEditTips(selected?.practiceTips ?? '');
    setEditYoutube(selected?.youtubeId ?? '');
    setEditScore(null);
    setEditPdf(null);
    setRemoveScore(false);
    setRemovePdf(false);
    setConfirmDelete(false);
    setEditMessage({ type: '', text: '' });
  }

  const updateDetail = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setEditDetails((prev) => ({ ...prev, [name]: value }));
  };

  const selectedTune = tunes.find((tune) => tune.id === editId);

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-2xl space-y-8">
          <div>
            <Link href="/services/lessons/resources" className="inline-flex items-center gap-2 font-medium text-amber-600 hover:text-amber-700">
              <ArrowLeft className="h-5 w-5" aria-hidden />
              Back to Tune Library
            </Link>
          </div>

          <div className="rounded-xl bg-white p-8 shadow-lg">
            <h1 className="mb-2 flex items-center gap-3 text-2xl font-bold text-gray-900">
              <Plus className="h-6 w-6 text-amber-600" aria-hidden />
              Add New Tune
            </h1>
            <p className="mb-6 text-sm text-gray-600">Saving updates the live tune library.</p>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="title" className="mb-2 block text-sm font-medium text-gray-700">
                  Title *
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="type" className="mb-2 block text-sm font-medium text-gray-700">
                    Type
                  </label>
                  <input
                    type="text"
                    id="type"
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    placeholder="e.g., Waltz, Jig, Scale"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="key" className="mb-2 block text-sm font-medium text-gray-700">
                    Key
                  </label>
                  <input
                    type="text"
                    id="key"
                    name="key"
                    value={formData.key}
                    onChange={handleInputChange}
                    placeholder="e.g., G Major, D Minor"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="composer" className="mb-2 block text-sm font-medium text-gray-700">
                    Composer
                  </label>
                  <input
                    type="text"
                    id="composer"
                    name="composer"
                    value={formData.composer}
                    onChange={handleInputChange}
                    placeholder="e.g., Traditional, Jay Ungar"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="difficulty" className="mb-2 block text-sm font-medium text-gray-700">
                    Difficulty
                  </label>
                  <select
                    id="difficulty"
                    name="difficulty"
                    value={formData.difficulty}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">Not set</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="description" className="mb-2 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label htmlFor="practiceTips" className="mb-2 block text-sm font-medium text-gray-700">
                  Practice tips
                </label>
                <textarea
                  id="practiceTips"
                  name="practiceTips"
                  value={formData.practiceTips}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Shown on the tune page only when filled."
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label htmlFor="youtubeId" className="mb-2 block text-sm font-medium text-gray-700">
                  YouTube Video ID
                </label>
                <input
                  type="text"
                  id="youtubeId"
                  name="youtubeId"
                  value={formData.youtubeId}
                  onChange={handleInputChange}
                  placeholder="e.g., E6SrQadACCc"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label htmlFor="tags" className="mb-2 block text-sm font-medium text-gray-700">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  id="tags"
                  name="tags"
                  value={formData.tags}
                  onChange={handleInputChange}
                  placeholder="e.g., irish, jig, traditional"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <fieldset className="space-y-6 rounded-lg border border-gray-200 p-4">
                <legend className="px-1 text-sm font-semibold text-gray-900">Sheet music</legend>
                <p className="text-sm text-gray-600">{SHEET_HELP}</p>
                <TuneFilePicker
                  label="Score file (MusicXML recommended)"
                  accept={SCORE_ACCEPT}
                  file={scoreFile}
                  onFileChange={setScoreFile}
                  hint="In MuseScore: File > Export > MusicXML, then choose .mxl."
                  warning={scoreDisplayWarning(scoreFile?.name)}
                  disabled={isSubmitting}
                />
                <TuneFilePicker
                  label="Printable PDF (optional)"
                  accept={PDF_ACCEPT}
                  file={pdfFile}
                  onFileChange={setPdfFile}
                  disabled={isSubmitting}
                />
              </fieldset>

              {message.text ? (
                <div role="status" className={`rounded-lg p-4 ${message.type === 'error' ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
                  {message.text}
                </div>
              ) : null}

              <AdminButton type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? 'Adding Tune...' : 'Add Tune'}
              </AdminButton>
            </form>
          </div>

          <div className="rounded-xl bg-white p-8 shadow-lg">
            <h2 className="mb-2 text-2xl font-bold text-gray-900">Edit a tune</h2>
            <p className="mb-6 text-sm text-gray-600">
              Change any detail, the video, practice tips, or sheet music files. Saving updates the live tune library.
            </p>
            <form onSubmit={handleEdit} className="space-y-6">
              <div>
                <label htmlFor="edit-tune" className="mb-2 block text-sm font-medium text-gray-700">
                  Tune
                </label>
                <select
                  id="edit-tune"
                  value={editId}
                  onChange={(event) => selectTune(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">Choose a tune</option>
                  {tunes.map((tune) => (
                    <option key={tune.id} value={tune.id}>
                      {tune.title}
                    </option>
                  ))}
                </select>
              </div>
              {editId ? (
                <>
                  <div>
                    <label htmlFor="edit-title" className="mb-2 block text-sm font-medium text-gray-700">
                      Title *
                    </label>
                    <input id="edit-title" name="title" type="text" value={editDetails.title} onChange={updateDetail} className={inputClass} required />
                    <p className="mt-2 text-sm text-gray-600">The tune&apos;s web address stays the same, so links you have shared keep working.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="edit-type" className="mb-2 block text-sm font-medium text-gray-700">Type</label>
                      <input id="edit-type" name="type" type="text" value={editDetails.type} onChange={updateDetail} placeholder="e.g., Waltz, Jig, Scale" className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="edit-key" className="mb-2 block text-sm font-medium text-gray-700">Key</label>
                      <input id="edit-key" name="key" type="text" value={editDetails.key} onChange={updateDetail} placeholder="e.g., G Major, D Minor" className={inputClass} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="edit-composer" className="mb-2 block text-sm font-medium text-gray-700">Composer</label>
                      <input id="edit-composer" name="composer" type="text" value={editDetails.composer} onChange={updateDetail} placeholder="e.g., Traditional, Jay Ungar" className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="edit-difficulty" className="mb-2 block text-sm font-medium text-gray-700">Difficulty</label>
                      <select id="edit-difficulty" name="difficulty" value={editDetails.difficulty} onChange={updateDetail} className={inputClass}>
                        <option value="">Not set</option>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="edit-description" className="mb-2 block text-sm font-medium text-gray-700">Description</label>
                    <textarea id="edit-description" name="description" value={editDetails.description} onChange={updateDetail} rows={3} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="edit-tags" className="mb-2 block text-sm font-medium text-gray-700">Tags (comma-separated)</label>
                    <input id="edit-tags" name="tags" type="text" value={editDetails.tags} onChange={updateDetail} placeholder="e.g., irish, jig, traditional" className={inputClass} />
                  </div>
                </>
              ) : null}
              <div>
                <label htmlFor="edit-youtube" className="mb-2 block text-sm font-medium text-gray-700">
                  YouTube link or video ID
                </label>
                <input
                  id="edit-youtube"
                  type="text"
                  value={editYoutube}
                  onChange={(event) => setEditYoutube(event.target.value)}
                  placeholder="https://youtu.be/..."
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                />
                <p className="mt-2 text-sm text-gray-600">
                  To start from the beginning, remove any start time such as &amp;t=100s. Leave blank for no video.
                </p>
              </div>
              <div>
                <label htmlFor="edit-tips" className="mb-2 block text-sm font-medium text-gray-700">
                  Practice tips
                </label>
                <textarea
                  id="edit-tips"
                  value={editTips}
                  onChange={(event) => setEditTips(event.target.value)}
                  rows={4}
                  placeholder="Shown on the tune page only when filled."
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-amber-500"
                />
              </div>
              {editId ? (
                <fieldset className="space-y-6 rounded-lg border border-gray-200 p-4">
                  <legend className="px-1 text-sm font-semibold text-gray-900">Sheet music</legend>
                  <p className="text-sm text-gray-600">{SHEET_HELP}</p>
                  <TuneFilePicker
                    label="Score file (MusicXML recommended)"
                    accept={SCORE_ACCEPT}
                    file={editScore}
                    onFileChange={setEditScore}
                    hint="In MuseScore: File > Export > MusicXML, then choose .mxl."
                    warning={scoreDisplayWarning(editScore?.name ?? (removeScore ? null : savedFileName(selectedTune?.museScorePath)))}
                    current={currentFile(selectedTune?.museScorePath)}
                    removeCurrent={removeScore}
                    onRemoveCurrentChange={setRemoveScore}
                    disabled={editSaving}
                  />
                  <TuneFilePicker
                    label="Printable PDF (optional)"
                    accept={PDF_ACCEPT}
                    file={editPdf}
                    onFileChange={setEditPdf}
                    current={currentFile(selectedTune?.sheetMusicPath)}
                    removeCurrent={removePdf}
                    onRemoveCurrentChange={setRemovePdf}
                    disabled={editSaving}
                  />
                </fieldset>
              ) : null}
              {editMessage.text ? (
                <div role="status" className={`rounded-lg p-4 ${editMessage.type === 'error' ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
                  {editMessage.text}
                </div>
              ) : null}
              <AdminButton type="submit" disabled={editSaving || deleting || !editId} className="w-full">
                {editSaving ? 'Saving...' : 'Save tune'}
              </AdminButton>
              {editId ? (
                <div className="flex flex-col gap-2 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-gray-600">
                    {confirmDelete
                      ? `Delete ${editDetails.title || 'this tune'} for good? Its sheet music files are deleted too.`
                      : 'Remove this tune from the library.'}
                  </p>
                  <div className="flex gap-2">
                    {confirmDelete ? (
                      <AdminButton variant="secondary" size="sm" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                        Cancel
                      </AdminButton>
                    ) : null}
                    <AdminButton variant="danger" size="sm" onClick={() => void handleDelete()} disabled={deleting || editSaving}>
                      {deleting ? 'Deleting...' : confirmDelete ? 'Yes, delete it' : 'Delete tune'}
                    </AdminButton>
                  </div>
                </div>
              ) : null}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
