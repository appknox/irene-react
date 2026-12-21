import { cn } from '@irene/ui/cn';
import { useOrganization } from '@/hooks/use-organization';
import type { ApiProject } from '@irene/api/services/project';

import { KnoxIqProjectCard } from './knoxiq-card';
import { ProjectCard } from './project-card';

interface ProjectCardsProps {
  projects: ApiProject[];
  dimmed: boolean;
}

/**
 * The listing as cards, laid out as many to a row as the width allows.
 *
 * @param props.projects - The page on screen.
 * @param props.dimmed - Fades the page while the next one loads.
 */
export function ProjectCards({ projects, dimmed }: Readonly<ProjectCardsProps>) {
  /*
    KnoxIQ reads a file as how exploitable its findings are, which is a
    different card rather than another row on this one.
  */
  const organization = useOrganization();
  const Card = organization.aiFeatures().knoxiq ? KnoxIqProjectCard : ProjectCard;

  return (
    <div
      className={cn(
        'grid grid-cols-[repeat(auto-fill,minmax(400px,1fr))] items-stretch gap-7',
        dimmed && 'opacity-60'
      )}
      aria-busy={dimmed}
      data-test-project-card-grid
    >
      {projects.map((project) => (
        <Card key={project.id} project={project} />
      ))}
    </div>
  );
}
