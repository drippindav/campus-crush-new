import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function PhotoEditor({ paths, files, onPathsChange, onFilesChange }) {
  const [previews, setPreviews] = useState([]);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const urls = files.map(file => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [files]);
  function addFiles(event) {
    const incoming = Array.from(event.target.files || []).filter(file => file.type.startsWith('image/'));
    const available = 5 - paths.length - files.length;
    setNotice(incoming.length > available ? 'You can keep up to 5 photos.' : '');
    onFilesChange([...files, ...incoming.slice(0, Math.max(0, available))]);
    event.target.value = '';
  }
  return <fieldset className="balance-setting">
    <legend>Profile photos</legend><p>Add up to five photos. The first is your main photo.</p>
    <div className="photo-edit-grid">
      {paths.map(path => <div className="photo-edit-tile" key={path}>
        <img src={supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl} alt="Saved profile photo"/>
        {paths[0] === path ? <small>Main photo</small> : <button type="button" onClick={() => onPathsChange([path, ...paths.filter(p => p !== path)])}>Make main</button>}
        <button type="button" onClick={() => onPathsChange(paths.filter(p => p !== path))}>Remove</button>
      </div>)}
      {previews.map((url, index) => <div className="photo-edit-tile" key={url}><img src={url} alt="New photo preview"/>
        <button type="button" onClick={() => onFilesChange(files.filter((_, i) => i !== index))}>Remove</button></div>)}
    </div>
    {paths.length + files.length < 5 && <label className="filter-field">Add photos<input type="file" accept="image/*" multiple onChange={addFiles}/></label>}
    {notice && <small role="status">{notice}</small>}
  </fieldset>;
}
