import { PROMPTS } from '../lib/community';

export default function PromptEditor({ value, onChange }) {
  function change(index, field, text) {
    const next = [...value];
    next[index] = { ...(next[index] || { question: PROMPTS[index], answer: '' }), [field]: text };
    onChange(next);
  }
  return <fieldset className="balance-setting">
    <legend>Profile prompts</legend><p>Answer up to two prompts to help students start a conversation.</p>
    {[0, 1].map(index => <div className="prompt-editor" key={index}>
      <label className="filter-field">Prompt {index + 1}<select value={value[index]?.question || PROMPTS[index]} onChange={e => change(index, 'question', e.target.value)}>
        {PROMPTS.map(prompt => <option key={prompt}>{prompt}</option>)}
      </select></label>
      <label className="filter-field">Your answer<input maxLength={120} value={value[index]?.answer || ''} onChange={e => change(index, 'answer', e.target.value)}/></label>
    </div>)}
  </fieldset>;
}
