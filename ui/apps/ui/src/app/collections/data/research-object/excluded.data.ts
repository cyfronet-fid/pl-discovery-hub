import { IExcludedFiltersConfig } from '@collections/repositories/types';
import { URL_PARAM_NAME } from './nav-config.data';

export const excludedResearchObjectFilters: IExcludedFiltersConfig = {
  id: URL_PARAM_NAME,
  excluded: [
    'unified_categories',
    'document_type',
    'resource_organisation',
    'author_names',
    'subject',
    'pids',
    'eosc_if',
  ],
};
