import type {
  SbomComponentListQuery,
  SbomInventoryListParams,
  SbomInventoryProjectsParams,
  SbomPageParams,
  SbomProjectListParams,
} from '@irene/api/services/sbom';

/* A module of their own, so a relation can name a key without importing the queries. */

type Id = number | string;

/** The cache keys for the SBOM screens. */
export const sbomKeys = {
  all: () => ['sbom'] as const,
  /** Every page of the apps, whatever it is narrowed to. */
  projectsAll: () => [...sbomKeys.all(), 'projects'] as const,
  projects: (params: SbomProjectListParams) => [...sbomKeys.projectsAll(), params] as const,
  project: (projectId: Id) => [...sbomKeys.all(), 'project', String(projectId)] as const,
  /** Every page of every app's scans. */
  projectFilesAll: () => [...sbomKeys.all(), 'project-files'] as const,
  projectFiles: (projectId: Id, params: SbomPageParams) =>
    [...sbomKeys.projectFilesAll(), String(projectId), params] as const,
  file: (fileId: Id) => [...sbomKeys.all(), 'file', String(fileId)] as const,
  scanSummariesAll: () => [...sbomKeys.all(), 'scan-summary'] as const,
  scanSummary: (projectId: Id, fileId: Id) =>
    [...sbomKeys.scanSummariesAll(), String(projectId), String(fileId)] as const,
  fileComponents: (fileId: Id, query: SbomComponentListQuery) =>
    [...sbomKeys.all(), 'file-components', String(fileId), query] as const,
  /* The tree pages through its own entries, so they are not the list's or the details page's. */
  treeRoots: (fileId: Id) => [...sbomKeys.all(), 'tree-roots', String(fileId)] as const,
  treeChildrenAll: () => [...sbomKeys.all(), 'tree-children'] as const,
  treeChildren: (componentId: Id) => [...sbomKeys.treeChildrenAll(), String(componentId)] as const,
  /** Everything one scan's tree has read, for marking it stale or dropping it. */
  tree: (fileId: Id) => [sbomKeys.treeRoots(fileId), sbomKeys.treeChildrenAll()],
  aiSummary: (fileId: Id) => [...sbomKeys.all(), 'ai-summary', String(fileId)] as const,
  component: (componentId: Id) => [...sbomKeys.all(), 'component', String(componentId)] as const,
  parents: (componentId: Id) => [...sbomKeys.all(), 'parents', String(componentId)] as const,
  vulnerabilities: (componentId: Id, params: SbomPageParams) =>
    [...sbomKeys.all(), 'vulnerabilities', String(componentId), params] as const,
  /* Every vulnerability at once, so it is not one of the pages above. */
  allVulnerabilities: (componentId: Id) =>
    [...sbomKeys.all(), 'all-vulnerabilities', String(componentId)] as const,
  fileReports: (fileId: Id) => [...sbomKeys.all(), 'file-reports', String(fileId)] as const,
  inventory: (params: SbomInventoryListParams) => [...sbomKeys.all(), 'inventory', params] as const,
  inventoryProjects: (componentId: Id, params: SbomInventoryProjectsParams) =>
    [...sbomKeys.all(), 'inventory-projects', String(componentId), params] as const,
};
