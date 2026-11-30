import type {AdminAssistantBlock} from '../assistant-context';
import {AssistantDataTable} from './assistant-data-table';
import {AssistantChart} from './chart';
import {InsightsBlock} from './insights';
import {KpiCards} from './kpi-cards';
import {AssistantNoticeBlock} from './notice';

export function AssistantBlock({block}: {block: AdminAssistantBlock}) {
  switch (block.type) {
    case 'chart':
      return <AssistantChart block={block} />;
    case 'data_table':
      return <AssistantDataTable block={block} />;
    case 'kpi_cards':
      return <KpiCards block={block} />;
    case 'insights':
      return <InsightsBlock block={block} />;
    case 'notice':
      return <AssistantNoticeBlock block={block} />;
    default:
      return null;
  }
}
