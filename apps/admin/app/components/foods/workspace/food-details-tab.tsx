import {type ReactNode, useEffect} from 'react';

import type {FoodDetail} from '@pikazz/models';

import {PageRail} from '../../common/page-frame';
import {scrollToSection, SettingsIndex, type SettingsIndexItem} from '../../common/settings-layout';
import {
  FoodAllergensSection,
  FoodFlagsSection,
  FoodIdentitySection,
  FoodSeasonSection,
  FoodUnitSection,
} from '../food-core-editor';
import {FoodMeasuresSection, FoodSubstitutesSection} from '../food-measures-editor';

export const DETAIL_SECTIONS = [
  'identity',
  'unit',
  'measures',
  'season',
  'allergens',
  'flags',
  'substitutes',
] as const;
export type DetailSection = (typeof DETAIL_SECTIONS)[number];

const anchor = (section: DetailSection) => `food-${section}`;

/** The rail's index: each section's name and, where it matters, what it still needs. */
function indexItems(food: FoodDetail): SettingsIndexItem[] {
  return [
    {id: anchor('identity'), label: 'Name and local names'},
    {id: anchor('unit'), label: 'Unit and shelf life'},
    {id: anchor('measures'), label: 'Measures', meta: food.units.length || undefined},
    {id: anchor('season'), label: 'Season', attention: food.effectiveSeasonStatus === 'UNSET'},
    {id: anchor('allergens'), label: 'Allergens', attention: !food.allergensChecked},
    {id: anchor('flags'), label: 'Dietary flags', meta: food.flags.length || undefined},
    {id: anchor('substitutes'), label: 'Substitutes', meta: food.substitutes.length || undefined},
  ];
}

export interface FoodDetailsTabProps {
  food: FoodDetail;
  editable: boolean;
  /** Section to bring into view on arrival (from a setup chip or a deep link). */
  section: DetailSection | undefined;
}

/**
 * Everything that describes the food on one page, one section per job, in the order it is
 * usually set up. The rail indexes the sections and follows the scroll (the Cloudflare bucket
 * settings index); each section saves on its own.
 */
export function FoodDetailsTab({food, editable, section}: FoodDetailsTabProps) {
  useEffect(() => {
    if (!section) return;
    scrollToSection(anchor(section));
    document
      .getElementById(anchor(section))
      ?.querySelector<HTMLElement>('input, button[role="combobox"], [role="combobox"]')
      ?.focus({preventScroll: true});
  }, [section]);

  const panels: Record<DetailSection, ReactNode> = {
    identity: <FoodIdentitySection food={food} editable={editable} />,
    unit: <FoodUnitSection food={food} editable={editable} />,
    measures: <FoodMeasuresSection food={food} editable={editable} />,
    season: <FoodSeasonSection food={food} editable={editable} />,
    allergens: <FoodAllergensSection food={food} editable={editable} />,
    flags: <FoodFlagsSection food={food} editable={editable} />,
    substitutes: <FoodSubstitutesSection food={food} editable={editable} />,
  };

  return (
    <>
      <PageRail>
        <SettingsIndex items={indexItems(food)} />
      </PageRail>
      <div className="mx-auto grid max-w-3xl gap-4 pb-10">
        {DETAIL_SECTIONS.map(key => (
          <div key={key} id={anchor(key)} className="scroll-mt-24">
            {panels[key]}
          </div>
        ))}
      </div>
    </>
  );
}
