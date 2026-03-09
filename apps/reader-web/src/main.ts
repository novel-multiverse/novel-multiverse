const STORY_SERVICE_URL = 'http://127.0.0.1:4103';
const STORAGE_KEY = 'nmv-last-story';

type Story = { id: string; title: string; summary: string };
type StoryNode = { id: string; title: string; content: string; nodeType: 'canonical' | 'branch'; parentNodeId: string | null };
type Branch = { id: string; sourceNodeId: string; currentNodeId: string; intent: string; status: string };
type BranchRun = { id: string; status: string; outputNodeId: string | null; generatedTitle: string; generatedContent: string };
type StoryGraph = { story: Story; nodes: StoryNode[]; branches: Branch[]; branchRuns: BranchRun[] };

type ReaderState = {
  storyId: string;
  graph: StoryGraph | null;
  error: string | null;
  loading: boolean;
};

const state: ReaderState = {
  storyId: localStorage.getItem(STORAGE_KEY) || '',
  graph: null,
  error: null,
  loading: false,
};

async function fetchGraph(storyId: string): Promise<StoryGraph> {
  const response = await fetch(`${STORY_SERVICE_URL}/stories/${storyId}/graph`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Failed to load story ${storyId}`);
  }
  return data as StoryGraph;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function render(): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;

  const branchRuns = state.graph?.branchRuns || [];
  const latestRun = branchRuns[branchRuns.length - 1];
  const nodes = state.graph?.nodes || [];
  const branches = state.graph?.branches || [];

  app.innerHTML = `
    <div class="reader-shell">
      <header class="reader-hero">
        <div>
          <p class="eyebrow">Novel Multiverse Reader</p>
          <h1>Branch Atlas</h1>
          <p class="hero-copy">A quiet reading wall for canon lines, branch cuts, and the latest generated continuation.</p>
        </div>
        <form id="story-picker" class="picker">
          <input name="storyId" placeholder="Paste a story id" value="${state.storyId}" />
          <button type="submit">${state.loading ? 'Loading…' : 'Load Graph'}</button>
        </form>
      </header>

      ${state.error ? `<section class="error-banner">${state.error}</section>` : ''}

      <main class="reader-grid">
        <section class="column story-column">
          <div class="column-head">
            <p class="eyebrow">Canon Line</p>
            <h2>${state.graph?.story.title || 'No story loaded'}</h2>
            <p>${state.graph?.story.summary || 'Load a story created in the studio to inspect its branch graph.'}</p>
          </div>
          <div class="node-stack">
            ${nodes.filter((node) => node.nodeType === 'canonical').map((node) => `
              <article class="node-card canon">
                <span class="node-tag">Canon</span>
                <h3>${node.title}</h3>
                <p>${escapeHtml(node.content)}</p>
              </article>
            `).join('') || '<article class="node-card empty"><p>No canonical node found yet.</p></article>'}
          </div>
        </section>

        <section class="column branch-column">
          <div class="column-head">
            <p class="eyebrow">Branch Paths</p>
            <h2>${branches.length} Active Cuts</h2>
            <p>Each branch advances by replacing its current node pointer with the newest generated node.</p>
          </div>
          <div class="branch-stack">
            ${branches.map((branch) => `
              <article class="branch-card">
                <div class="branch-title-row">
                  <h3>${branch.intent}</h3>
                  <span>${branch.status}</span>
                </div>
                <p>source: ${branch.sourceNodeId}</p>
                <p>current: ${branch.currentNodeId}</p>
              </article>
            `).join('') || '<article class="branch-card empty"><p>No branches loaded yet.</p></article>'}
          </div>
          <div class="node-stack">
            ${nodes.filter((node) => node.nodeType === 'branch').map((node) => `
              <article class="node-card branch">
                <span class="node-tag">Branch</span>
                <h3>${node.title}</h3>
                <p class="lineage">parent → ${node.parentNodeId || 'none'}</p>
                <p>${escapeHtml(node.content)}</p>
              </article>
            `).join('') || '<article class="node-card empty"><p>No branch nodes persisted yet.</p></article>'}
          </div>
        </section>

        <section class="column output-column">
          <div class="column-head">
            <p class="eyebrow">Latest Run</p>
            <h2>${latestRun?.generatedTitle || 'No generated output yet'}</h2>
            <p>${latestRun ? `${latestRun.status} · output node ${latestRun.outputNodeId || 'pending'}` : 'Runs created in studio will surface here.'}</p>
          </div>
          <article class="reading-card">
            ${(latestRun?.generatedContent || 'The most recent branch continuation will appear here once a run completes.')
              .split('\n\n')
              .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
              .join('')}
          </article>
        </section>
      </main>
    </div>
  `;

  document.querySelector<HTMLFormElement>('#story-picker')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget as HTMLFormElement;
    const form = new FormData(formElement);
    const storyId = String(form.get('storyId') || '').trim();
    if (!storyId) {
      state.error = 'Enter a story id or create one in studio first.';
      render();
      return;
    }

    state.loading = true;
    state.error = null;
    state.storyId = storyId;
    render();

    try {
      const graph = await fetchGraph(storyId);
      state.graph = graph;
      localStorage.setItem(STORAGE_KEY, storyId);
    } catch (error) {
      state.graph = null;
      state.error = (error as Error).message;
    } finally {
      state.loading = false;
      render();
    }
  });
}

import './styles.css';

if (state.storyId) {
  state.loading = true;
  render();
  fetchGraph(state.storyId)
    .then((graph) => {
      state.graph = graph;
      state.error = null;
    })
    .catch((error) => {
      state.error = (error as Error).message;
    })
    .finally(() => {
      state.loading = false;
      render();
    });
} else {
  render();
}
