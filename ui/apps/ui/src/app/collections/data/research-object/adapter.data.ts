import { IAdapter, IResult } from '../../repositories/types';
import { IOpenAIREResult } from '../openair.model';
import { COLLECTION } from './search-metadata.data';
import { URL_PARAM_NAME } from './nav-config.data';
import {
  toArray,
  toValueWithLabel,
} from '@collections/filters-serializers/utils';
import { transformLanguages } from '@collections/data/shared-tags';
import {
  constructIdentifierTag,
  parseStatistics,
  toInterPatternsSecondaryTag,
} from '@collections/data/utils';
import { ConfigService } from '../../../services/config.service';
import { formatPublicationDate } from '@collections/data/utils';

interface ResearchObjectRecord {
  research_object?: string | string[];
  subject?: string[];
  funder_names?: string[];
}

export const researchObjectAdapter: IAdapter = {
  id: URL_PARAM_NAME,
  adapter: (
    record: Partial<IOpenAIREResult & ResearchObjectRecord> & { id: string }
  ): IResult => {
    const researchObject = toArray(record.research_object);
    return {
      isResearchProduct: true,
      isLinkedToOtherEntities: record.is_linked_to_other_entities === true,
      id: record.id,
      exportData: record.exportation || [],
      title: record.title?.join(' ') || '',
      description: record.description?.join(' ') || '',
      documentType: researchObject,
      urls: record.url,
      languages: transformLanguages(record.language),
      license: record.license,
      funder: toArray(record.funder_names),
      date: formatPublicationDate(record.publication_date),
      redirectUrl:
        record.url?.find((url) => !!url) ||
        `${
          ConfigService.config?.eosc_explore_url
        }/search/result?id=${encodeURIComponent(
          record.id.split('|').pop() || ''
        )}`,
      coloredTags: [],
      tags: [
        {
          label: 'Author',
          values: toValueWithLabel(toArray(record.author_names)),
          filter: 'author_names',
          showMoreThreshold: 10,
        },
        {
          label: 'EOSC Node',
          values: toValueWithLabel(toArray(record.node)),
          filter: 'node',
          showMoreThreshold: 4,
        },
        {
          label: 'Publisher',
          values: toValueWithLabel(toArray(record.publisher)),
          filter: 'publisher',
        },
        {
          label: 'Identifier',
          values: constructIdentifierTag(record.pids),
          filter: 'pids',
          showMoreThreshold: 4,
        },
      ],
      type: { label: 'research_object', value: 'research_object' },
      collection: COLLECTION,
      secondaryTags: [
        toInterPatternsSecondaryTag(record.eosc_if ?? [], 'eosc_if'),
        {
          iconPath: '/assets/tag.svg',
          label: 'Subjects: ',
          values: toValueWithLabel(toArray(record.subject)),
          filter: 'subject',
          type: 'url',
        },
      ],
      ...parseStatistics(record),
    };
  },
};
