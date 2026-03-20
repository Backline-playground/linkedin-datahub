import React, { useCallback, useMemo } from 'react';

import { NestedSelectOption } from '@components/components/Select/Nested/types';
import { EntityFilterField, FilterValue, FilterValueOption } from '@app/searchV2/filters/types';
import {
    deduplicateOptions,
    useFilterOptionsBySearchQuery,
    useLoadAggregationOptions,
} from '@app/searchV2/filters/value/utils';
import { ENTITY_SUB_TYPE_FILTER_NAME, FILTER_DELIMITER } from '@app/searchV2/utils/constants';
import { useEntityRegistry } from '@app/useEntityRegistry';
import { EntityType } from '@src/types.generated';
import { NestedSelect } from '@components/components/Select/Nested/NestedSelect';

interface Props {
    field: EntityFilterField;
    values: FilterValue[];
    defaultOptions: FilterValueOption[];
    onChangeValues: (newValues: FilterValue[]) => void;
    includeSubTypes?: boolean;
    includeCount?: boolean;
    aggregationsEntityTypes?: Array<EntityType>;
}

export default function EntityTypeSelect({
    field,
    values,
    defaultOptions,
    onChangeValues,
    includeSubTypes = true,
    includeCount = false,
    aggregationsEntityTypes,
}: Props) {
    const entityRegistry = useEntityRegistry();
    const { displayName } = field;

    const selectedValues = useMemo(() => values.map((v) => v.value), [values]);

    const { options: aggOptions, loading: aggLoading } = useLoadAggregationOptions({
        field,
        visible: true,
        includeCounts: includeCount,
        aggregationsEntityTypes,
    });

    const allOptions = [...defaultOptions, ...deduplicateOptions(defaultOptions, aggOptions)];

    const [searchQuery, setSearchQuery] = React.useState<string | undefined>(undefined);
    const localSearchOptions = useFilterOptionsBySearchQuery(allOptions, searchQuery);
    const finalOptions = searchQuery ? localSearchOptions : allOptions;

    const nestedOptions: NestedSelectOption[] = useMemo(() => {
        // Build nested options structure - flatten parent and children into single array
        const rootOptions = finalOptions.filter((option) => !option.value.includes(FILTER_DELIMITER));
        
        const options: NestedSelectOption[] = [];
        
        rootOptions.forEach((option) => {
            const countText = includeCount && option.count !== undefined ? ` (${option.count})` : '';
            const label = entityRegistry.getEntityName(option.value as EntityType) || option.value;
            
            // Check if this parent has children (subtypes)
            const hasChildren = includeSubTypes && finalOptions.some(
                (opt) =>
                    opt.value.includes(FILTER_DELIMITER) &&
                    opt.value.startsWith(option.value + FILTER_DELIMITER),
            );
            
            // Add parent option only if it has children or is selectable
            options.push({
                value: option.value,
                label: label + countText,
                displayName: option.displayName || option.value,
                isParent: hasChildren,
                entity: option.entity,
            });

            if (includeSubTypes && hasChildren) {
                // Add children (subtypes)
                const children = finalOptions
                    .filter(
                        (opt) =>
                            opt.value.includes(FILTER_DELIMITER) &&
                            opt.value.startsWith(option.value + FILTER_DELIMITER),
                    );
                
                children.forEach((childOption) => {
                    const [, subType] = childOption.value.split(FILTER_DELIMITER);
                    const childCountText = includeCount && childOption.count !== undefined ? ` (${childOption.count})` : '';
                    
                    options.push({
                        value: childOption.value,
                        label: subType + childCountText,
                        displayName: childOption.displayName || subType,
                        parentValue: option.value,
                        entity: childOption.entity,
                    });
                });
            }
        });

        return options;
    }, [finalOptions, includeSubTypes, includeCount, entityRegistry]);

    const initialValues = useMemo(() => {
        return nestedOptions.filter((opt) => selectedValues.includes(opt.value));
    }, [nestedOptions, selectedValues]);

    const handleUpdate = useCallback(
        (selectedOptions: NestedSelectOption[]) => {
            const selectedValues = selectedOptions.map((opt) => opt.value);
            onChangeValues(
                selectedValues.map((value) => ({
                    field: field.field,
                    value,
                    entity: null,
                })),
            );
        },
        [onChangeValues, field.field],
    );

    const handleSearch = useCallback((query: string) => {
        setSearchQuery(query || undefined);
    }, []);

    return (
        <NestedSelect
            options={nestedOptions}
            initialValues={initialValues}
            onUpdate={handleUpdate}
            onSearch={handleSearch}
            isMultiSelect
            width="fit-content"
            dataTestId="filter-entity-type"
            size="sm"
            showSearch
            searchPlaceholder={`Search ${displayName}`}
            renderCustomOptionText={(option) => (
                <span>{option.label}</span>
            )}
            showClear
            isLoadingParentChildList={aggLoading}
            selectLabelProps={{ variant: 'labeled', label: displayName }}
        />
    );
}
