import { CaretDown } from '@phosphor-icons/react';
import React, { useCallback, useMemo, useState } from 'react';
import styled from 'styled-components';

import { Menu } from '@components';
import { MenuItemType } from '@components/components/Menu/types';

import MoreFilterOption from '@app/searchV2/filters/MoreFilterOption';
import { FilterScenarioType } from '@app/searchV2/filters/render/types';
import { useFilterRendererRegistry } from '@app/searchV2/filters/render/useFilterRenderer';
import { SearchFilterLabel } from '@app/searchV2/filters/styledComponents';
import { FilterPredicate } from '@app/searchV2/filters/types';
import useSearchFilterAnalytics from '@app/searchV2/filters/useSearchFilterAnalytics';
import { getNumActiveFiltersForGroupOfFilters } from '@app/searchV2/filters/utils';
import { useAppConfig } from '@src/app/useAppConfig';

import { FacetFilterInput, FacetMetadata } from '@types';

const CaretIcon = styled(CaretDown)<{ $isOpen?: boolean }>`
    transition: transform 0.2s ease;
    ${(props) => props.$isOpen && 'transform: rotate(180deg);'}
`;

interface Props {
    filters: FacetMetadata[];
    activeFilters: FacetFilterInput[];
    filterPredicates: FilterPredicate[];
    onChangeFilters: (newFilters: FacetFilterInput[]) => void;
}

export default function MoreFilters({ filters, filterPredicates, activeFilters, onChangeFilters }: Props) {
    const { trackShowMoreEvent } = useSearchFilterAnalytics();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const numActiveFilters = getNumActiveFiltersForGroupOfFilters(activeFilters, filters);
    const filterRendererRegistry = useFilterRendererRegistry();
    const { config } = useAppConfig();

    function updateFiltersAndClose(newFilters: FacetFilterInput[]) {
        onChangeFilters(newFilters);
        setIsMenuOpen(false);
    }

    const handleOpenChange = useCallback(
        (open: boolean) => {
            if (open) {
                trackShowMoreEvent(activeFilters.length, filters.length);
            }
            setIsMenuOpen(open);
        },
        [activeFilters.length, filters.length, trackShowMoreEvent],
    );

    // Build menu items for each filter
    const menuItems = useMemo(() => {
        const items: MenuItemType[] = [];

        filters.forEach((filter, index) => {
            const hasRenderer = filterRendererRegistry.hasRenderer(filter.field);

            items.push({
                type: 'item',
                key: filter.field,
                title: filter.field,
                render: () => (
                    <div style={{ padding: '4px' }}>
                        {hasRenderer ? (
                            filterRendererRegistry.render(filter.field, {
                                scenario: FilterScenarioType.SEARCH_V2_SECONDARY,
                                filter,
                                activeFilters,
                                onChangeFilters: updateFiltersAndClose,
                                config,
                            })
                        ) : (
                            <MoreFilterOption
                                filter={filter}
                                activeFilters={activeFilters}
                                filterPredicates={filterPredicates}
                                onChangeFilters={updateFiltersAndClose}
                            />
                        )}
                    </div>
                ),
            });
        });

        return items;
    }, [filters, filterPredicates, activeFilters, filterRendererRegistry, config]);

    return (
        <Menu
            open={isMenuOpen}
            onOpenChange={handleOpenChange}
            placement="bottomRight"
            trigger={['click']}
            items={menuItems}
        >
            <SearchFilterLabel data-testid="more-filters-dropdown" $isActive={!!numActiveFilters}>
                More {numActiveFilters ? `(${numActiveFilters}) ` : ''}
                <CaretIcon size={12} $isOpen={isMenuOpen} />
            </SearchFilterLabel>
        </Menu>
    );
}
