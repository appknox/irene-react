import { useState } from 'react';
import type { Key } from 'react-aria-components/Tree';

import { SbomComponentTree } from '@/features/sbom/components/component-tree';
import { SbomNavigationProvider } from '@/features/sbom/contexts/navigation-context';
import type { SbomFile } from '@irene/api/services/sbom';

export interface SbomTreeHostProps {
  file: SbomFile;
  focus?: { componentId: string; parentId: string };
  multipleParents?: string;
  packageName?: string;
  navigation: { hrefOf: () => string; open: () => void };
}

/** The tree on its own, with the expanded keys above it as a page holds them. */
export function SbomTreeHost({
  navigation,
  packageName = '',
  ...props
}: Readonly<SbomTreeHostProps>) {
  const [expandedKeys, setExpandedKeys] = useState<Set<Key>>(new Set());

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomComponentTree
        {...props}
        packageName={packageName}
        expandedKeys={expandedKeys}
        onExpandedChange={setExpandedKeys}
      />
    </SbomNavigationProvider>
  );
}
