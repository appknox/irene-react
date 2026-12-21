import { createEmbeddedScreen } from '@/embed/pages/create-screen';
import { ProjectListRoute } from './pages';

/** The project listing, drawn inside irene's own `/dashboard/projects` route. */
export const ProjectList = createEmbeddedScreen({
  basePath: '/dashboard/projects',
  defaultPath: '/dashboard/projects',

  pages: [{ path: '/', component: ProjectListRoute }],
});
