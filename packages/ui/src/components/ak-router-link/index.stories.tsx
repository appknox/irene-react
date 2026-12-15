import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { AkLink } from '@irene/ui/ak-link';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkTypography } from '@irene/ui/ak-typography';
import { StorySection } from '@irene/ui/story-layout';

/**
 * A router of two screens, so the links have routes to name.
 *
 * Storybook renders a component rather than an application, so the screens a
 * story links between are built here on a memory history.
 *
 * @param from - What the screen the story opens on draws.
 * @returns The router, ready to provide.
 */
const routerOf = (from: () => React.ReactElement) => {
  const rootRoute = createRootRoute();

  const fromRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/from',
    component: from,
  });

  const toRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/to',
    validateSearch: (search: Record<string, unknown>) => search,
    component: () => <AkTypography>The team page, opened without a reload.</AkTypography>,
  });

  return createRouter({
    routeTree: rootRoute.addChildren([fromRoute, toRoute]),
    history: createMemoryHistory({ initialEntries: ['/from'] }),
  });
};

const meta = {
  title: 'Components/AkRouterLink',
  component: AkRouterLink,
  tags: ['autodocs'],
} satisfies Meta<typeof AkRouterLink>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A link that opens another screen of the same application. */
export const Playground: Story = {
  render: () => (
    <RouterProvider
      router={routerOf(() => (
        <AkRouterLink to="/to" search={{ team_query: 'Platform' }}>
          Platform
        </AkRouterLink>
      ))}
    />
  ),
};

/** It is `AkLink` behind the router's link, so every colour and weight is its own. */
export const Styling: Story = {
  render: () => (
    <RouterProvider
      router={routerOf(() => (
        <div className="flex w-full flex-col gap-8">
          <StorySection title="Colours">
            <div className="flex items-center gap-6">
              <AkRouterLink to="/to">Default</AkRouterLink>

              <AkRouterLink to="/to" color="primary">
                Primary
              </AkRouterLink>

              <AkRouterLink to="/to" color="textSecondary">
                Secondary
              </AkRouterLink>
            </div>
          </StorySection>

          <StorySection title="Underlined on hover, or always">
            <div className="flex items-center gap-6">
              <AkRouterLink to="/to" underline="hover">
                On hover
              </AkRouterLink>

              <AkRouterLink to="/to" underline="always">
                Always
              </AkRouterLink>
            </div>
          </StorySection>
        </div>
      ))}
    />
  ),
};

/**
 * What belongs to the router and what does not: an address the routes name is
 * this component, anything else — another site, a download, a new tab — stays
 * the plain `AkLink`.
 */
export const BesideAPlainLink: Story = {
  render: () => (
    <RouterProvider
      router={routerOf(() => (
        <div className="flex flex-col gap-2.75">
          <AkRouterLink to="/to">A screen of this application</AkRouterLink>

          <AkLink href="https://appknox.com" target="_blank" rel="noreferrer">
            A page outside it
          </AkLink>
        </div>
      ))}
    />
  ),
};
