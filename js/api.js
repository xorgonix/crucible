
const api = {
  async getAllProjects() {
    const res = await fetch('/api/projects');
    if (!res.ok) throw new Error('Failed to load projects');
    return res.json();
  },

  async getProject(id) {
    const res = await fetch(`/api/projects/${id}`);
    if (!res.ok) throw new Error('Project not found');
    return res.json();
  },

  async saveProject(project) {
    project.metadata = project.metadata || {};
    project.metadata.updated_at = new Date().toISOString();
    const res = await fetch(`/api/projects/${project.project_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });
    if (!res.ok) throw new Error('Failed to save project');
    return res.json();
  },

  async deleteProject(id) {
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete project');
  },

  async getSetting(key) {
    const res = await fetch(`/api/settings/${key}`);
    if (!res.ok) return null;
    return res.json();
  },

  async setSetting(key, value) {
    const res = await fetch(`/api/settings/${key}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
    if (!res.ok) throw new Error('Failed to save setting');
  },
};


