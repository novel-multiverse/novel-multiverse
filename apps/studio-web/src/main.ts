const STORY_SERVICE_URL = 'http://127.0.0.1:4103';
const STORAGE_KEY = 'nmv-last-story';

type Story = { id: string; title: string; summary: string };
type StoryNode = { id: string; title: string; content: string; openLoops: string[]; nodeType: 'canonical' | 'branch'; parentNodeId: string | null };
type Branch = { id: string; sourceNodeId: string; currentNodeId: string; intent: string; status: string };
type BranchRun = { id: string; status: string; outputNodeId: string | null; generatedTitle: string; generatedContent: string; plannedTools: string[] };

type StudioState = {
  story: Story | null;
  canonicalNode: StoryNode | null;
  branch: Branch | null;
  run: BranchRun | null;
  activity: string[];
  busy: string | null;
};

const state: StudioState = {
  story: null,
  canonicalNode: null,
  branch: null,
  run: null,
  activity: [],
  busy: null,
};

function readSavedStoryId(): string {
  return localStorage.getItem(STORAGE_KEY) || '';
}

function saveStoryId(storyId: string): void {
  localStorage.setItem(STORAGE_KEY, storyId);
}

function pushActivity(message: string): void {
  state.activity = [`${new Date().toLocaleTimeString()}  ${message}`, ...state.activity].slice(0, 8);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${STORY_SERVICE_URL}${path}`, init);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Request failed: ${response.status}`);
  }
  return data as T;
}

function render(): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;

  app.innerHTML = `
    <div class="studio-shell">
      <aside class="signal-panel">
        <div class="signal-head">
          <p class="eyebrow">Novel Multiverse Studio</p>
          <h1>Fork Control Room</h1>
          <p class="lede">Build canon. Cut a branch. Launch the next node.</p>
        </div>
        <div class="signal-grid">
          <section class="signal-card">
            <p class="card-label">Current Story</p>
            <strong>${state.story?.title || 'No active story yet'}</strong>
            <span>${state.story?.id || 'Create one below'}</span>
          </section>
          <section class="signal-card">
            <p class="card-label">Current Branch</p>
            <strong>${state.branch?.intent || 'No branch yet'}</strong>
            <span>${state.branch?.id || 'Fork from canon to activate'}</span>
          </section>
          <section class="signal-card">
            <p class="card-label">Latest Run</p>
            <strong>${state.run?.status || 'idle'}</strong>
            <span>${state.run?.generatedTitle || 'Run output will appear here'}</span>
          </section>
        </div>
        <section class="activity-card">
          <div class="activity-head">
            <p class="card-label">Signal Log</p>
            <a href="http://127.0.0.1:5174" target="_blank" rel="noreferrer">Open Reader Wall</a>
          </div>
          <ul class="activity-list">
            ${state.activity.map((line) => `<li>${line}</li>`).join('') || '<li>No actions yet.</li>'}
          </ul>
        </section>
      </aside>

      <main class="studio-main">
        <section class="hero-panel">
          <div>
            <p class="eyebrow">Phase 1 Demo</p>
            <h2>Canon to branch in one surface.</h2>
          </div>
          <div class="hero-actions">
            <button id="reload-story" class="ghost">Reload Saved Story</button>
            <span class="busy">${state.busy ? `Running: ${state.busy}` : 'Ready'}</span>
          </div>
        </section>

        <section class="panel cluster">
          <div class="panel-head">
            <h3>1. Create Canon Story</h3>
            <p>Set the canonical line that every branch will cut away from.</p>
          </div>
          <form id="story-form" class="stack-form">
            <label>
              <span>Story title</span>
              <input name="title" placeholder="Lincheng Files" required value="${state.story?.title || 'Lincheng Files'}" />
            </label>
            <label>
              <span>Summary</span>
              <textarea name="summary" rows="3" placeholder="Canonical mystery line">${state.story?.summary || 'Canonical mystery line'}</textarea>
            </label>
            <button type="submit">Create Story</button>
          </form>
        </section>

        <section class="panel cluster">
          <div class="panel-head">
            <h3>2. Anchor Canon Node</h3>
            <p>Persist the node that branches will fork from.</p>
          </div>
          <form id="node-form" class="stack-form">
            <label>
              <span>Node title</span>
              <input name="title" placeholder="Night Platform" required value="${state.canonicalNode?.title || 'Night Platform'}" />
            </label>
            <label>
              <span>Node content</span>
              <textarea name="content" rows="5" placeholder="Canonical node content" required>${state.canonicalNode?.content || 'The protagonist stands on the rain-soaked platform and realizes leaving now would bury the truth forever.'}</textarea>
            </label>
            <label>
              <span>Open loops</span>
              <textarea name="openLoops" rows="3" placeholder="One per line">${state.canonicalNode?.openLoops.join('\n') || 'Anonymous letter sender\nMentor disappearance'}</textarea>
            </label>
            <button type="submit">Create Canon Node</button>
          </form>
        </section>

        <section class="panel duo">
          <div class="cluster">
            <div class="panel-head">
              <h3>3. Fork Branch</h3>
              <p>Give the branch a clean divergence intent.</p>
            </div>
            <form id="branch-form" class="stack-form">
              <label>
                <span>Branch intent</span>
                <textarea name="intent" rows="4" placeholder="Let the protagonist stay and investigate the truth">${state.branch?.intent || 'Let the protagonist stay in the city and investigate the truth'}</textarea>
              </label>
              <button type="submit">Fork Branch</button>
            </form>
          </div>

          <div class="cluster">
            <div class="panel-head">
              <h3>4. Run Continuation</h3>
              <p>Launch AI continuation from the branch current node.</p>
            </div>
            <form id="run-form" class="stack-form">
              <label>
                <span>Continuity notes</span>
                <textarea name="continuity" rows="4" placeholder="One per line">Keep the hero distrustful of authority
Do not resolve every open loop at once</textarea>
              </label>
              <button type="submit">Run Branch</button>
            </form>
          </div>
        </section>

        <section class="panel output-panel">
          <div class="panel-head">
            <h3>Latest Branch Payload</h3>
            <p>${state.run ? `${state.run.generatedTitle} · ${state.run.status}` : 'No branch output yet.'}</p>
          </div>
          <div class="output-grid">
            <div class="output-column">
              <p class="card-label">Planned Tools</p>
              <ul class="tool-list">
                ${state.run?.plannedTools.map((tool) => `<li>${tool}</li>`).join('') || '<li>Run a branch to see the tool loop.</li>'}
              </ul>
            </div>
            <article class="output-column prose-box">
              <p class="card-label">Generated Content</p>
              <div>${state.run?.generatedContent.replace(/\n/g, '<br /><br />') || 'The next branch node will render here once a run completes.'}</div>
            </article>
          </div>
        </section>
      </main>
    </div>
  `;

  bindEvents();
}

function bindEvents(): void {
  document.querySelector<HTMLButtonElement>('#reload-story')?.addEventListener('click', async () => {
    const storyId = readSavedStoryId();
    if (!storyId) {
      pushActivity('No saved story id found in local storage.');
      render();
      return;
    }

    state.busy = 'reload story';
    render();
    try {
      const graph = await request<{ story: Story; nodes: StoryNode[]; branches: Branch[]; branchRuns: BranchRun[] }>(`/stories/${storyId}/graph`);
      state.story = graph.story;
      state.canonicalNode = graph.nodes.find((node) => node.nodeType === 'canonical') || null;
      state.branch = graph.branches[graph.branches.length - 1] || null;
      state.run = graph.branchRuns[graph.branchRuns.length - 1] || null;
      pushActivity(`Reloaded story ${graph.story.title}.`);
    } catch (error) {
      pushActivity((error as Error).message);
    } finally {
      state.busy = null;
      render();
    }
  });

  document.querySelector<HTMLFormElement>('#story-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget as HTMLFormElement;
    const form = new FormData(formElement);
    state.busy = 'create story';
    render();
    try {
      const story = await request<Story>('/stories', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: String(form.get('title') || ''),
          summary: String(form.get('summary') || ''),
        }),
      });
      state.story = story;
      state.canonicalNode = null;
      state.branch = null;
      state.run = null;
      saveStoryId(story.id);
      pushActivity(`Created story ${story.title}.`);
    } catch (error) {
      pushActivity((error as Error).message);
    } finally {
      state.busy = null;
      render();
    }
  });

  document.querySelector<HTMLFormElement>('#node-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!state.story) {
      pushActivity('Create a story first.');
      render();
      return;
    }

    const formElement = event.currentTarget as HTMLFormElement;
    const form = new FormData(formElement);
    const openLoops = String(form.get('openLoops') || '')
      .split('\n')
      .map((entry) => entry.trim())
      .filter(Boolean);

    state.busy = 'create canonical node';
    render();
    try {
      const node = await request<StoryNode>(`/stories/${state.story.id}/nodes`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: String(form.get('title') || ''),
          content: String(form.get('content') || ''),
          openLoops,
          promptContextDigest: `canon:${Date.now()}`,
          characterStateSnapshot: {
            hero: {
              mood: 'hesitant',
              goal: 'find the truth',
            },
          },
          timelineSnapshot: {
            day: 12,
            weather: 'rain',
          },
        }),
      });
      state.canonicalNode = node;
      pushActivity(`Created canonical node ${node.title}.`);
    } catch (error) {
      pushActivity((error as Error).message);
    } finally {
      state.busy = null;
      render();
    }
  });

  document.querySelector<HTMLFormElement>('#branch-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!state.canonicalNode) {
      pushActivity('Create the canonical node before forking.');
      render();
      return;
    }

    const formElement = event.currentTarget as HTMLFormElement;
    const form = new FormData(formElement);
    state.busy = 'fork branch';
    render();
    try {
      const branch = await request<Branch>(`/nodes/${state.canonicalNode.id}/forks`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          intent: String(form.get('intent') || ''),
        }),
      });
      state.branch = branch;
      state.run = null;
      pushActivity(`Forked branch ${branch.id}.`);
    } catch (error) {
      pushActivity((error as Error).message);
    } finally {
      state.busy = null;
      render();
    }
  });

  document.querySelector<HTMLFormElement>('#run-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!state.branch) {
      pushActivity('Fork a branch before running it.');
      render();
      return;
    }

    const formElement = event.currentTarget as HTMLFormElement;
    const form = new FormData(formElement);
    const continuityNotes = String(form.get('continuity') || '')
      .split('\n')
      .map((entry) => entry.trim())
      .filter(Boolean);

    state.busy = 'run branch';
    render();
    try {
      const run = await request<BranchRun>(`/branches/${state.branch.id}/runs`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ continuityNotes }),
      });
      state.run = run;
      const latestBranch = await request<Branch>(`/branches/${state.branch.id}`);
      state.branch = latestBranch;
      pushActivity(`Completed branch run ${run.id}.`);
    } catch (error) {
      pushActivity((error as Error).message);
    } finally {
      state.busy = null;
      render();
    }
  });
}

import './styles.css';

render();
