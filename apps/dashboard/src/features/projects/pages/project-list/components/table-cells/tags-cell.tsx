import { memo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiProject } from '@irene/api/services/project';

/*
  The table lays out to its content, and the tags sit in a box that scrolls
  rather than wraps, which has no width of its own to lay out to. Without a
  floor the column collapses to about one chip, so it is given the same 200px
  the package name and the version columns are declared at.
*/
const TAGS_MIN_WIDTH = 'min-w-50';

/** The tags on the project's most recent upload, which scroll sideways rather than wrap. */
const TagsCellContent = function TagsCell({ project }: Readonly<{ project: ApiProject }>) {
  const tags = project.last_file?.tags ?? [];

  if (tags.length === 0) {
    return (
      <AkTypography
        tag="span"
        variant="body2"
        className={`block ${TAGS_MIN_WIDTH}`}
        data-test-project-tags-empty
      >
        {akMT('fileCompare.noTagsMessage')}
      </AkTypography>
    );
  }

  return (
    <span
      className={`
        flex min-h-6.5 items-center gap-2 overflow-x-auto whitespace-nowrap ${TAGS_MIN_WIDTH}
      `}
      data-test-project-tags-cell
    >
      {tags.map((tag) => (
        <AkChip
          key={tag.id}
          label={tag.name}
          variant="outlined"
          className="h-6.5 rounded-sm bg-background-subtle"
        />
      ))}
    </span>
  );
};

export const TagsCell = memo(TagsCellContent);
