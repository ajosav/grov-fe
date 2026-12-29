import {BarChart3, Eye, MoreHorizontal, Package, Pencil, Warehouse} from 'lucide-react';
import {useNavigate} from 'react-router';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@pikazz/ui';

import {foodPath} from '../../../paths';

export interface FoodRowActionsProps {
  foodId: string;
  name: string;
  canManage: boolean;
}

/** Quick access to the food workspace tabs, like the product row menu. */
export function FoodRowActions({foodId, name, canManage}: FoodRowActionsProps) {
  const navigate = useNavigate();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`}>
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void navigate(foodPath(foodId))}>
          <Eye aria-hidden /> Open workspace
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void navigate(foodPath(foodId, 'products'))}>
          <Package aria-hidden /> Products
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void navigate(foodPath(foodId, 'stock'))}>
          <Warehouse aria-hidden /> Stock and supply
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void navigate(foodPath(foodId, 'forecasting'))}>
          <BarChart3 aria-hidden /> Forecasting
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void navigate(foodPath(foodId, 'details'))}>
          <Pencil aria-hidden /> {canManage ? 'Edit food' : 'Food details'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
