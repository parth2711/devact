import { useMemo, useState } from 'react';
import { FileText, Folder, Search } from 'lucide-react';
import '../pages/TrackerWorkspace.css';

function Branch({ branch, expanded }) {
  const nodes = [...branch.values()].sort((a,b) => Number(b.folder)-Number(a.folder) || a.name.localeCompare(b.name));
  return <ul>{nodes.map(node => <li key={node.name}>
    {node.folder ? <details open={expanded || undefined}><summary><Folder size={14} /> {node.name}</summary><Branch branch={node.children} expanded={expanded} /></details>
      : <span><FileText size={13} /> {node.name}</span>}
  </li>)}</ul>;
}
export default function RepositoryTree({ tree }) {
  const [query, setQuery] = useState('');
  const filtered = query.trim().toLowerCase();
  const branch = useMemo(() => {
    const root = new Map();
    for (const { path, type } of tree) {
      if (!path.toLowerCase().includes(filtered)) continue;
      let current = root;
      const parts = path.split('/');
      parts.forEach((name,index) => {
        const folder = index < parts.length-1 || type === 'tree';
        if (!current.has(name)) current.set(name,{ name, folder, children:new Map() });
        current = current.get(name).children;
      });
    }
    return root;
  },[tree,filtered]);
  return <div className="repo-tree-browser">
    <label><Search size={15} aria-hidden="true" /><input type="search" aria-label="Filter repository paths" placeholder="Filter paths…" value={query} onChange={event => setQuery(event.target.value)} /></label>
    {branch.size ? <Branch key={filtered ? 'results':'browse'} branch={branch} expanded={Boolean(filtered)} /> : <p>No files or directories match the current filter.</p>}
  </div>;
}
