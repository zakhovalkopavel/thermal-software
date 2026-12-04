/** CMS section tile icons under `frontend/public/brand/docs/icons/`. */
export const CMS_SECTION_ICONS = {
  sizePx: 28,
  subSizePx: 22,
  basePath: '/brand/docs/icons',
  names: [
    'origins',
    'research',
    'system',
    'ai',
    'risks',
    'people',
    'ideas',
    'nutrition',
    'spectrum',
    'overview',
    'capabilities',
    'structure',
    'heading',
  ],
} as const;

export type CmsSectionIconName = (typeof CMS_SECTION_ICONS.names)[number];

/** MUI `sx` mask rules for each section icon. */
export const CMS_SECTION_ICON_SX = Object.fromEntries(
  CMS_SECTION_ICONS.names.map((name) => [
    `& .cms-section-icon--${name}`,
    {
      '--cms-section-icon': `url(${CMS_SECTION_ICONS.basePath}/${name}.svg)`,
    },
  ]),
) as Record<string, { '--cms-section-icon': string }>;
