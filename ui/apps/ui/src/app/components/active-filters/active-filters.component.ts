import { Component } from '@angular/core';
import { Observable, filter, map } from 'rxjs';

import { FiltersConfigsRepository } from '@collections/repositories/filters-configs.repository';
import { UntilDestroy } from '@ngneat/until-destroy';
import { IActiveFilter } from './type';
import { CustomRoute } from '@collections/services/custom-route.service';
import { toActiveFilters } from './utils';
import { Router } from '@angular/router';
import { removeFilterValue } from '@collections/filters-serializers/filters-serializers.utils';
import { toArray } from '@collections/filters-serializers/utils';
import { truncate } from 'lodash-es';

@UntilDestroy()
@Component({
  selector: 'ess-active-filters',
  template: `
    <section *ngIf="$any(activeFilters$ | async)?.length > 0" class="filters">
      <span
        *ngIf="$any(activeFilters$ | async).length > 0"
        id="clear-all-badge"
        class="btn btn-primary"
        style="cursor: pointer"
        (click)="clearAll()"
      >
        Clear filters
      </span>

      <div class="badge" *ngFor="let activeFilter of activeFilters$ | async">
        <span class="{{ activeFilter.label }}">{{ activeFilter.label }}: </span>
        <span>{{
          activeFilter.uiValue | filterPipe: activeFilter.filter
        }}</span>
        <span
          class="close-btn btn-primary"
          (click)="removeFilter(activeFilter.filter, activeFilter.value)"
          >✕</span
        >
      </div>
    </section>
  `,
})
export class ActiveFiltersComponent {
  activeFilters$: Observable<IActiveFilter[]> = this._customRoute.params$.pipe(
    filter(({ collection }) => !!collection),
    map((params) => {
      const collection = this._customRoute.collection();
      const filtersConfigs =
        this._filtersConfigsRepository.get(collection).filters;
      const activeFilters = toActiveFilters(
        this._customRoute.fqMap(),
        filtersConfigs
      );
      const relatedObjectId = params['browse_resources_id'];
      const hasRelatedIdentifierFilter = toArray(params.fq).some((fq) =>
        fq.startsWith('related_identifiers:')
      );

      if (typeof relatedObjectId === 'string' && hasRelatedIdentifierFilter) {
        const relatedObjectTitle = params['browse_resources_title'];
        activeFilters.unshift({
          filter: 'browse_resources',
          value: relatedObjectId,
          uiValue: truncate(
            typeof relatedObjectTitle === 'string'
              ? relatedObjectTitle
              : relatedObjectId,
            { length: 80, omission: '...' }
          ),
          label: 'Research Object',
        });
      }

      return activeFilters;
    })
  );

  constructor(
    private _customRoute: CustomRoute,
    private _router: Router,
    private _filtersConfigsRepository: FiltersConfigsRepository
  ) {}

  async removeFilter(filter: string, value: string) {
    if (filter === 'browse_resources') {
      const escapedId = value.replace(/[\\"]/g, '\\$&');
      const relatedIdentifierFilter = `related_identifiers:("${escapedId}")`;
      const excludeObjectFilter = `-id:"${escapedId}"`;
      const remainingFilters = this._customRoute
        .fq()
        .filter(
          (fq) => fq !== relatedIdentifierFilter && fq !== excludeObjectFilter
        );

      await this._router.navigate([], {
        queryParams: {
          fq: remainingFilters,
          browse_resources_id: null,
          browse_resources_title: null,
        },
        queryParamsHandling: 'merge',
      });
      return;
    }

    await this._router.navigate([], {
      queryParams: {
        fq: removeFilterValue(
          this._customRoute.fqMap(),
          filter,
          value,
          this._filtersConfigsRepository.get(this._customRoute.collection())
            .filters
        ),
      },
      queryParamsHandling: 'merge',
    });
  }
  async clearAll() {
    await this._router.navigate([], {
      queryParams: {
        fq: [],
        browse_resources_id: null,
        browse_resources_title: null,
      },
      queryParamsHandling: 'merge',
    });
  }
}
