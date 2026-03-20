import React from 'react';
import { CSSProperties } from 'styled-components';

import SearchFilterView from '@app/searchV2/filters/SearchFilterView';
import SimpleEntityFilter from '@app/searchV2/filters/SimpleEntityFilter';
import EntityTypeSelect from '@app/searchV2/filters/EntityTypeSelect';
import { FieldType, FilterPredicate } from '@app/searchV2/filters/types';
import useSearchFilterDropdown from '@app/searchV2/filters/useSearchFilterDropdown';
import { useFilterDisplayName } from '@app/searchV2/filters/utils';
import {
    DOMAINS_FILTER_NAME,
    GLOSSARY_TERMS_FILTER_NAME,
    OWNERS_FILTER_NAME,
    PLATFORM_FILTER_NAME,
    TAGS_FILTER_NAME,
} from '@app/searchV2/utils/constants';

import { FacetFilterInput, FacetMetadata } from '@types';

interface Props {
    filter: FacetMetadata;
    activeFilters: FacetFilterInput[];
    onChangeFilters: (newFilters: FacetFilterInput[]) => void;
    filterPredicates: FilterPredicate[];
    labelStyle?: CSSProperties;
    shouldUseAggregationsFromFilter?: boolean;
}

export default function SearchFilter({
    filter,
    filterPredicates,
    activeFilters,
    onChangeFilters,
    labelStyle,
    shouldUseAggregationsFromFilter,
}: Props) {
    const { finalAggregations, updateFilters, numActiveFilters, manuallyUpdateFilters } = useSearchFilterDropdown({
        filter,
        activeFilters,
        onChangeFilters,
        shouldUseAggregationsFromFilter,
    });

    const currentFilterPredicate = filterPredicates?.find((obj) =>
        obj.field.field.includes(filter.field),
    ) as FilterPredicate;

    const displayName = useFilterDisplayName(filter, currentFilterPredicate?.field?.displayName);

    // Use SimpleSelect directly for entity-type filters
    // to avoid double-wrapping with ValueSelector popover
    if (
        currentFilterPredicate?.field.type === FieldType.ENTITY
    ) {
        return (
            <SimpleEntityFilter
                field={currentFilterPredicate?.field}
                values={currentFilterPredicate?.values || []}
                defaultOptions={finalAggregations}
                onChangeValues={updateFilters}
                includeCount
                displayName={displayName}
            />
        );
    }

    // Use NestedSelect for entity type filter (with parent-child structure)
    if (
        currentFilterPredicate?.field.type === FieldType.NESTED_ENTITY_TYPE
    ) {
        return (
            <EntityTypeSelect
                field={currentFilterPredicate?.field}
                values={currentFilterPredicate?.values || []}
                defaultOptions={finalAggregations}
                onChangeValues={updateFilters}
                includeCount
                aggregationsEntityTypes={finalAggregations.map((agg) => agg.entity?.type).filter(Boolean)}
            />
        );
    }

    console.log('>>>currentFilterPredicate?.field', currentFilterPredicate?.field);

    return (
        <SearchFilterView
            filterPredicate={currentFilterPredicate}
            numActiveFilters={numActiveFilters}
            filterOptions={finalAggregations}
            displayName={displayName}
            onChangeValues={updateFilters}
            labelStyle={labelStyle}
            manuallyUpdateFilters={manuallyUpdateFilters}
        />
    );
}
