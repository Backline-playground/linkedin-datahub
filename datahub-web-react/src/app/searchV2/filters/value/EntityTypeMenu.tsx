/* eslint-disable import/no-cycle */
import React, { useCallback, useMemo, useState } from 'react';
import styled from 'styled-components';

import { Dropdown } from '@components';
import { Loader } from '@components/components/Loader/Loader';

import NoResultsFoundPlaceholder from '@app/searchV2/searchBarV2/components/NoResultsFoundPlaceholder';
import { mapFilterOption } from '@app/searchV2/filters/mapFilterOption';
import { FilterField, FilterValue, FilterValueOption } from '@app/searchV2/filters/types';
import { OptionList } from '@app/searchV2/filters/value/styledComponents';
import {
    deduplicateOptions,
    useFilterOptionsBySearchQuery,
    useLoadAggregationOptions,
} from '@app/searchV2/filters/value/utils';
import { ENTITY_SUB_TYPE_FILTER_NAME, FILTER_DELIMITER } from '@app/searchV2/utils/constants';
import { useEntityRegistry } from '@app/useEntityRegistry';
import { EntityType } from '@src/types.generated';

const DropdownPanel = styled.div`
    background-color: ${(props) => props.theme.colors.bg};
    border: 1px solid ${(props) => props.theme.colors.border};
    border-radius: 12px;
    box-shadow: ${(props) => props.theme.colors.shadowMd};
    min-width: 200px;
    max-width: 400px;
    padding: 4px;
    max-height: 400px;
    overflow: auto;
`;

const SearchInputWrapper = styled.div`
    padding: 4px;
`;

interface Props {
    field: FilterField;
    values: FilterValue[];
    defaultOptions: FilterValueOption[];
    onChangeValues: (newValues: FilterValue[]) => void;
    includeSubTypes?: boolean;
    includeCount?: boolean;
    className?: string;
    aggregationsEntityTypes?: Array<EntityType>;
    isOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    triggerElement: React.ReactNode;
}

export default function EntityTypeMenu({
    field,
    values,
    defaultOptions,
    onChangeValues,
    includeSubTypes = true,
    includeCount = false,
    className,
    aggregationsEntityTypes,
    isOpen,
    onOpenChange,
    triggerElement,
}: Props) {
    const entityRegistry = useEntityRegistry();
    const { displayName } = field;

    const [searchQuery, setSearchQuery] = useState<string | undefined>(undefined);

    const { options: aggOptions, loading: aggLoading } = useLoadAggregationOptions({
        field,
        visible: true,
        includeCounts: includeCount,
        aggregationsEntityTypes,
    });

    const allOptions = [...defaultOptions, ...deduplicateOptions(defaultOptions, aggOptions)];

    const localSearchOptions = useFilterOptionsBySearchQuery(allOptions, searchQuery);

    const finalOptions = searchQuery ? localSearchOptions : allOptions;

    const filterMenuOptions = useMemo(() => {
        return finalOptions
            .filter((option) => !option.value.includes(FILTER_DELIMITER))
            .map((option) => {
                const nestedOptions = includeSubTypes
                    ? aggOptions
                          .filter(
                              (aggOption) =>
                                  aggOption.value.includes(FILTER_DELIMITER) &&
                                  aggOption.value.includes(option.value),
                          )
                          .map((aggOption) => ({ field: ENTITY_SUB_TYPE_FILTER_NAME, ...aggOption }))
                    : undefined;
                return mapFilterOption({
                    filterOption: {
                        field: field.field,
                        value: option.value,
                        count: option.count,
                        entity: option.entity,
                        displayName: option.displayName,
                    },
                    includeCount,
                    entityRegistry,
                    selectedFilterOptions: values.map((value) => {
                        return { field: field.field, value: value.value };
                    }),
                    setSelectedFilterOptions: (newOptions) =>
                        onChangeValues(
                            newOptions.map((op) => {
                                return { field: field.field, value: op.value, entity: null };
                            }),
                        ),
                    nestedOptions,
                });
            });
    }, [finalOptions, includeSubTypes, aggOptions, field, includeCount, entityRegistry, values, onChangeValues]);

    const handleOpenChange = useCallback(
        (open: boolean) => {
            if (open) {
                // Reset search query when opening
                setSearchQuery(undefined);
            }
            onOpenChange?.(open);
        },
        [onOpenChange],
    );

    return (
        <Dropdown
            open={isOpen}
            onOpenChange={handleOpenChange}
            placement="bottomRight"
            trigger={['click']}
            dropdownRender={() => (
                <DropdownPanel className={className}>
                    <SearchInputWrapper>
                        <input
                            type="text"
                            placeholder={`Search ${displayName}...`}
                            value={searchQuery || ''}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid var(--border-default, #d1d5db)',
                                borderRadius: '8px',
                                fontSize: '14px',
                                outline: 'none',
                            }}
                        />
                    </SearchInputWrapper>
                    <OptionList>
                        {aggLoading ? (
                            <Loader size="sm" />
                        ) : filterMenuOptions.length === 0 ? (
                            <NoResultsFoundPlaceholder />
                        ) : (
                            filterMenuOptions.map((opt) => <React.Fragment key={opt.key}>{opt.label}</React.Fragment>)
                        )}
                    </OptionList>
                </DropdownPanel>
            )}
        >
            {triggerElement}
        </Dropdown>
    );
}
