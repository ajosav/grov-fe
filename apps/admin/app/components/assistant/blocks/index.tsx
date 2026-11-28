import type {AdminAssistantBlock} from '../assistant-context';
import {DataTable} from './assistant-data-table';
import {AssistantChart} from './chart';
import {KpiCards} from './kpi-cards';
import {AssistantNoticeBlock} from './notice';

export function AssistantBlock({block}: {block: AdminAssistantBlock}) {
  switch (block.type) {
    case 'chart':
      return <AssistantChart block={block} />;
    case 'data_table':
      return <DataTable block={block} />;
    case 'kpi_cards':
      return <KpiCards block={block} />;
    case 'notice':
      return <AssistantNoticeBlock block={block} />;
    default:
      return null;
  }
}
