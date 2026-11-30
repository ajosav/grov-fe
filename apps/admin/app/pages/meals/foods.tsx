import {useState} from 'react';

import {Leaf} from 'lucide-react';

import {useDebounce, useFoods} from '@grov/hooks';
import {appConfig, type FoodStatus, PERMISSIONS} from '@grov/models';
import {PageHeader} from '@grov/shared';
import {
  Badge,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@grov/ui';

import {ListSection} from '../../components/inventory/list-section';
import type {AdminRouteHandle} from '../../lib/access/route-access';
import type {Route} from './+types/foods';

export const handle = {
  requires: {allOf: [PERMISSIONS.FOODS.READ]},
} satisfies AdminRouteHandle;

export const meta: Route.MetaFunction = () => [{title: `Foods · ${appConfig.brandName} admin`}];

const STATUS: Record<FoodStatus, string> = {
  CANDIDATE: 'Candidate',
  ACTIVE: 'Active',
  RETIRED: 'Retired',
};

export default function Foods() {
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim());
  const foods = useFoods(q ? {q} : {});
  const rows = foods.data?.pages.flatMap(page => page.data) ?? [];

  return (
    <>
      <PageHeader title="Foods" />
      <ListSection
        label="Foods"
        query={foods}
        count={rows.length}
        toolbar={
          <Input
            type="search"
            aria-label="Search foods"
            placeholder="Search by food or local name"
            maxLength={120}
            value={search}
            onChange={event => setSearch(event.target.value)}
            className="w-full max-w-sm"
          />
        }
        empty={{
          icon: <Leaf />,
          title: q ? 'No matching foods' : 'No foods yet',
          description: q
            ? 'Try another name or spelling.'
            : 'Foods appear here when they are added.',
        }}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Food</TableHead>
              <TableHead className="hidden @lg:table-cell">Group</TableHead>
              <TableHead className="hidden @lg:table-cell">Base unit</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(food => (
              <TableRow key={food.id}>
                <TableCell className="font-semibold">{food.name}</TableCell>
                <TableCell className="hidden capitalize @lg:table-cell">
                  {food.foodGroup.toLowerCase().replaceAll('_', ' ')}
                </TableCell>
                <TableCell className="hidden @lg:table-cell">{food.baseUnit}</TableCell>
                <TableCell>
                  <Badge tone={food.status === 'ACTIVE' ? 'leaf' : 'neutral'}>
                    {STATUS[food.status]}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ListSection>
    </>
  );
}
