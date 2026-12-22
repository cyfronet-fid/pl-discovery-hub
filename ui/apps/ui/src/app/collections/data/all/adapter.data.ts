import { IAdapter, IResult } from '../../repositories/types';
import { URL_PARAM_NAME } from './nav-config.data';
import { COLLECTION } from './search-metadata.data';
import { IOpenAIREResult } from '@collections/data/openair.model';
import {
  constructIdentifierTag,
  findRelatedResearchObjectUrl,
  formatPublicationDate,
  toInterPatternsSecondaryTag,
} from '@collections/data/utils';
import { IDataSource } from '@collections/data/data-sources/data-source.model';
import { IGuideline } from '@collections/data/guidelines/guideline.model';
import { IService } from '@collections/data/services/service.model';
import {
  toArray,
  toValueWithLabel,
} from '@collections/filters-serializers/utils';
import {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  toBetaTag,
  transformLanguages,
} from '@collections/data/shared-tags';
import {
  parseStatistics,
  toKeywordsSecondaryTag,
} from '@collections/data/utils';
import { ConfigService } from '../../../services/config.service';
import { IBundle } from '@collections/data/bundles/bundle.model';
import { IProvider } from '@collections/data/providers/provider.model';

export const redirectUrlAdapter = (
  type: string,
  data: Partial<
    IOpenAIREResult & IDataSource & IService & IGuideline & IBundle & IProvider
  >
) => {
  switch (type) {
    case 'dataset':
    case 'publication':
    case 'software':
    case 'research_object':
    case 'other':
      return (
        (type === 'research_object' ? data.url?.find((url) => !!url) : '') ||
        (type === 'software' && data.id?.startsWith('https://w3id.org')
          ? data.id
          : '') ||
        `${
          ConfigService.config?.eosc_explore_url
        }/search/result?id=${encodeURIComponent(
          data.id?.split('|')?.pop() || ''
        )}`
      );
    case 'data source':
      return data?.pid
        ? `${
            ConfigService.config?.eu_marketplace_url
          }/services/${encodeURIComponent(data.pid || '')}`
        : '';
    case 'service':
      return `${
        ConfigService.config?.eu_marketplace_url
      }/services/${encodeURIComponent(data.slug || '')}`;
    case 'bundle':
      return `${
        ConfigService.config?.eu_marketplace_url
      }/services/${encodeURIComponent(data.service_id || '')}`;
    case 'provider':
      return `${
        ConfigService.config?.eu_marketplace_url
      }/providers/${encodeURIComponent(data.pid || '')}`;
    case 'interoperability guideline':
      return '/guidelines/' + encodeURIComponent(data.id || '');
    default:
      return '';
  }
};

export const logoUrlAdapter = (
  type: string,
  data: Partial<
    IOpenAIREResult & IDataSource & IService & IGuideline & IBundle & IProvider
  >
) => {
  switch (type) {
    case 'data source':
      return data.pid
        ? `${
            ConfigService.config?.eu_marketplace_url
          }/services/${encodeURIComponent(data.pid || '')}/logo`
        : '';
    case 'service':
      return data.slug
        ? `${
            ConfigService.config?.eu_marketplace_url
          }/services/${encodeURIComponent(data.slug || '')}/logo`
        : '';
    case 'provider':
      return `${
        ConfigService.config?.eu_marketplace_url
      }/providers/${encodeURIComponent(data?.pid || '')}/logo`;
    default:
      return '';
  }
};

export const orderUrlAdapter = (
  type: string,
  data: Partial<
    IOpenAIREResult & IDataSource & IService & IGuideline & IBundle & IProvider
  >
) => {
  switch (type) {
    case 'data source':
      return data.pid
        ? `${
            ConfigService.config?.eu_marketplace_url
          }/services/${encodeURIComponent(data.pid || '')}/offers`
        : '';
    case 'service':
      return data.slug
        ? `${
            ConfigService.config?.eu_marketplace_url
          }/services/${encodeURIComponent(data.slug || '')}/offers`
        : '';
    case 'bundle':
      return `${
        ConfigService.config?.eu_marketplace_url
      }/services/${encodeURIComponent(data.service_id || '')}/offers`;
    default:
      return '';
  }
};

const forInteroperabilityGuidelinesValueAdapter = (value: string = '') => {
  const valueToLowerCase = value.toLowerCase();
  return valueToLowerCase.indexOf('interoperability') !== -1
    ? 'guideline'
    : value;
};

const extractDate = (
  data: Partial<
    IOpenAIREResult & IDataSource & IService & IGuideline & IBundle & IProvider
  >
) => {
  switch (data.type) {
    case 'interoperability guideline':
      return data['publication_year']
        ? data['publication_year'].toString()
        : '';
    case 'publication':
    case 'software':
    case 'research_object':
    case 'dataset':
    case 'other':
      return formatPublicationDate(data['publication_date']);
    default:
      return undefined;
  }
};

const setIsResearchProduct = (
  data: Partial<
    IOpenAIREResult & IDataSource & IService & IGuideline & IBundle & IProvider
  >
) => {
  switch (data.type) {
    case 'publication':
    case 'software':
    case 'research_object':
    case 'dataset':
    case 'other':
      return true;
    default:
      return false;
  }
};

export const allCollectionsAdapter: IAdapter = {
  id: URL_PARAM_NAME,
  adapter: (
    data: Partial<
      IOpenAIREResult &
        IDataSource &
        IService &
        IGuideline &
        IBundle &
        IProvider & { research_object?: string | string[] }
    > & {
      id: string;
    }
  ): IResult => ({
    isResearchProduct: setIsResearchProduct(data),
    isLinkedToOtherEntities: data.is_linked_to_other_entities === true,
    relatedResearchObjectUrl: findRelatedResearchObjectUrl(
      data.related_identifiers
    ),
    id: data.id,
    pid: data.pid,
    serviceId: data.service_id,
    iid: data.iid?.[0],
    title: data?.title?.join(' ') || '',
    description: data?.description?.join(' ') || '',
    documentType:
      data.type === 'research_object'
        ? toArray(data.research_object)
        : data?.document_type,
    date: extractDate(data),
    languages: transformLanguages(data?.language),
    redirectUrl:
      data.type === 'software' && data.id.startsWith('https://w3id.org')
        ? data.id
        : redirectUrlAdapter(data.type || '', data),
    logoUrl: logoUrlAdapter(data.type || '', data),
    orderUrl: orderUrlAdapter(data.type || '', data),
    exportData: data.exportation || [],
    urls: data.url,
    horizontal: data?.horizontal,
    license: data?.license,
    funder: data?.funder,
    coloredTags: [],
    relatedOrganisations: data?.related_organisation_titles || [],
    tags:
      data.type === 'bundle'
        ? []
        : [
            {
              label: 'Author',
              values: toValueWithLabel(toArray(data?.author_names)),
              filter: 'author_names',
              showMoreThreshold: 10,
            },
            {
              label: 'EOSC Node',
              values: toValueWithLabel(toArray(data?.node)),
              filter: 'node',
              showMoreThreshold: 4,
            },
            {
              label: 'Publisher',
              values: toValueWithLabel(toArray(data?.publisher)),
              filter: 'publisher',
            },
            {
              label: 'Organisation',
              values: toValueWithLabel(toArray(data?.resource_organisation)),
              filter: 'resource_organisation',
            },
            {
              label: 'Identifier',
              values: constructIdentifierTag(data?.pids),
              filter: 'pids',
              showMoreThreshold: 4,
            },
            {
              label: 'Scientific domain',
              values: toValueWithLabel(toArray(data?.scientific_domains)),
              filter: 'scientific_domains',
            },
            {
              label: 'Interoperability guideline',
              values: toValueWithLabel(toArray(data.guidelines)),
              filter: 'guidelines_str',
            },
            {
              label: 'Related organisations',
              values: toValueWithLabel(
                toArray(data?.related_organisation_titles)
              ),
              filter: 'related_organisation_titles',
            },
          ],
    type: {
      label: data.type === 'bundle' ? 'bundles' : data.type || '',
      value: forInteroperabilityGuidelinesValueAdapter(data.type)?.replace(
        / +/gm,
        '-'
      ),
    },
    collection: COLLECTION,
    secondaryTags: [
      toInterPatternsSecondaryTag(data.eosc_if ?? [], 'eosc_if'),
      toKeywordsSecondaryTag(data.keywords ?? [], 'keywords'),
    ],
    offers: data.offers ?? [],
    ...parseStatistics(data),
  }),
};
