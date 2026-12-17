import { useEffect, useState } from 'react';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function ImageUploader({ file, setFile, existingPreview = '' }) {
  const [localError, setLocalError] = useState('');
  const [objectUrl, setObjectUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setObjectUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleChange(event) {
    const selected = event.target.files?.[0] ?? null;
    setLocalError('');
    if (selected && !ACCEPTED_TYPES.includes(selected.type)) {
      setLocalError('Choose a JPG, PNG, or WebP image.');
      event.target.value = '';
      setFile(null);
      return;
    }
    if (selected && selected.size > MAX_FILE_BYTES) {
      setLocalError('Image must be 5 MB or smaller.');
      event.target.value = '';
      setFile(null);
      return;
    }
    setFile(selected);
  }

  const preview = objectUrl || existingPreview;

  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700">
        Ticket image {existingPreview ? <span className="font-normal text-slate-500">(optional when editing)</span> : <span className="text-rose-700">*</span>}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleChange} className="mt-2 block w-full cursor-pointer rounded-xl border border-slate-300 bg-white text-sm text-slate-600 file:mr-4 file:cursor-pointer file:border-0 file:bg-emerald-50 file:px-4 file:py-3 file:font-bold file:text-emerald-800 hover:file:bg-emerald-100" />
      </label>
      <p className="mt-1.5 text-xs text-slate-500">JPG, PNG, or WebP · up to 5 MB</p>
      {localError && <p role="alert" className="mt-2 text-sm text-rose-700">{localError}</p>}
      {preview && <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        <img src={preview} alt="Ticket image preview" className={`max-h-72 w-full object-contain ${file ? '' : 'blur-sm'}`} />
        {!file && <p className="px-3 py-2 text-center text-xs text-slate-500">Protected preview of the current ticket image</p>}
      </div>}
    </div>
  );
}
