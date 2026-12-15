import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { AkRouteBreadcrumbs, type RouteBreadcrumb } from '@irene/ui/ak-route-breadcrumbs';
import { AkTypography } from '@irene/ui/ak-typography';

/* What each page declares about itself, which is all the trail is built from. */
const ORGANIZATION: RouteBreadcrumb = {
  title: 'Organization',
  route: 'authenticated.dashboard.organization',
  to: '/organization',
  isRootCrumb: true,
};

const TEAMS: RouteBreadcrumb = {
  title: 'Teams',
  route: 'authenticated.dashboard.organization.teams',
  to: '/organization/teams',
  parentCrumb: ORGANIZATION,
  siblingRoutes: ['authenticated.dashboard.organization.users'],
};

const TEAM: RouteBreadcrumb = {
  title: 'Platform',
  route: 'authenticated.dashboard.organization.teams.team',
  to: '/organization/teams/4',
  models: ['4'],
  parentCrumb: TEAMS,
};

/**
 * A router whose open page declares the step given.
 *
 * The trail is read off the open route rather than passed in, so a story needs
 * a router around it; a memory history keeps it to the story.
 *
 * @param breadcrumb - What the open page says about where it sits.
 * @returns The router, ready to provide.
 */
const routerShowing = (breadcrumb: RouteBreadcrumb) => {
  const rootRoute = createRootRoute();

  const pageRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    staticData: { breadcrumb: () => breadcrumb },

    component: () => (
      <div className="flex w-full flex-col gap-3.5">
        <AkRouteBreadcrumbs />

        <AkTypography variant="h5">{breadcrumb.title}</AkTypography>
      </div>
    ),
  });

  return createRouter({
    routeTree: rootRoute.addChildren([pageRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
};

const meta = {
  title: 'Components/AkRouteBreadcrumbs',
  component: AkRouteBreadcrumbs,
  tags: ['autodocs'],
} satisfies Meta<typeof AkRouteBreadcrumbs>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A page two levels down: the pages above it are links, and it is not. */
export const Playground: Story = {
  render: () => <RouterProvider router={routerShowing(TEAM)} />,
};

/** A page below the one that starts the trail. */
export const OneLevelDown: Story = {
  render: () => <RouterProvider router={routerShowing(TEAMS)} />,
};

/** A page that starts the trail has nothing above it, so the trail is the page itself. */
export const ARootPage: Story = {
  render: () => <RouterProvider router={routerShowing(ORGANIZATION)} />,
};

/** A page that declares no step of its own draws nothing at all. */
export const NothingDeclared: Story = {
  render: function NoTrail() {
    const rootRoute = createRootRoute();

    const pageRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/',

      component: () => (
        <div className="flex w-full flex-col gap-3.5">
          <AkRouteBreadcrumbs />

          <AkTypography color="textSecondary">No trail is drawn above this page.</AkTypography>
        </div>
      ),
    });

    return (
      <RouterProvider
        router={createRouter({
          routeTree: rootRoute.addChildren([pageRoute]),
          history: createMemoryHistory({ initialEntries: ['/'] }),
        })}
      />
    );
  },
};
