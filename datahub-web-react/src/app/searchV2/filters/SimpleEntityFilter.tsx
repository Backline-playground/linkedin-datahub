import { debounce } from 'lodash';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';

import { SimpleSelect } from '@components';
import { SelectOption } from '@components/components/Select/types';
import { getFilterIconAndLabel } from '@app/searchV2/filters/utils';
import { EntityFilterField, FilterValue, FilterValueOption } from '@app/searchV2/filters/types';
import {
    deduplicateOptions,
    useFilterOptionsBySearchQuery,
    useLoadSearchOptions,
} from '@app/searchV2/filters/value/utils';
import { useEntityRegistry } from '@app/useEntityRegistry';
import { isTag } from '@src/app/entityV2/tag/utils';
import TagLink from '@src/app/sharedV2/tags/TagLink';
import { DomainLink } from '@src/app/sharedV2/tags/DomainLink';
import Term from '@src/app/sharedV2/tags/term/Term';
import EntityIcon from '@src/app/searchV2/autoCompleteV2/components/icon/EntityIcon';
import { Entity, EntityType, CorpUser, GlossaryTerm, GlossaryTermAssociation, Domain } from '@src/types.generated';

interface EntitySelectOption extends SelectOption {
    value: string;
    entity: FilterValueOption['entity'];
}

interface Props {
    field: EntityFilterField;
    values: FilterValue[];
    defaultOptions: FilterValueOption[];
    onChangeValues: (newValues: FilterValue[]) => void;
    includeCount?: boolean;
    displayName: string;
}

const TagOptionContainer = styled.span`
    display: block;
    max-width: 100%;
`;

function TagOption({ entity }: { entity: Entity }) {
    const tag = (isTag(entity) && entity) || undefined;
    if (tag === undefined) return null;
    return (
        <TagOptionContainer>
            <TagLink tag={tag} enableTooltip={false} enableDrawer={false} fontSize={14} />
        </TagOptionContainer>
    );
}

const OwnerOptionContainer = styled.div`
    display: flex;
    flex-direction: row;
    gap: 8px;
    align-items: center;
`;

const OwnerInfoContainer = styled.div`
    display: flex;
    flex-direction: column;
    gap: 2px;
`;

function OwnerOption({ entity }: { entity: Entity }) {
    const entityRegistry = useEntityRegistry();
    const displayName = entityRegistry.getDisplayName(entity.type, entity);
    const subtitle = entity.type === EntityType.CorpUser ? (entity as CorpUser)?.properties?.email : undefined;

    return (
        <OwnerOptionContainer>
            <EntityIcon entity={entity} size={20} />
            <OwnerInfoContainer>
                <span style={{ fontSize: '14px', fontWeight: 500 }}>{displayName}</span>
                {subtitle && (
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary, #666)' }}>{subtitle}</span>
                )}
            </OwnerInfoContainer>
        </OwnerOptionContainer>
    );
}

function GlossaryTermOption({ entity }: { entity: Entity }) {
    const glossaryTerm = entity as GlossaryTerm;
    const termAssociation: GlossaryTermAssociation = {
        term: glossaryTerm,
        actor: null,
        created: null,
    };

    return <Term term={termAssociation} readOnly fontSize={14} enableTooltip={false} />;
}

function DomainOption({ entity }: { entity: Entity }) {
    const domain = entity as Domain;
    return <DomainLink domain={domain} readOnly fontSize={14} enableTooltip={false} />;
}

export default function SimpleEntityFilter({
    field,
    values,
    defaultOptions,
    onChangeValues,
    includeCount = false,
    displayName,
}: Props) {
    const entityRegistry = useEntityRegistry();
    const isSearchable = !!field.entityTypes?.length;
    const isTagFilter = field.entityTypes?.includes(EntityType.Tag);
    const isOwnerFilter =
        field.entityTypes?.includes(EntityType.CorpUser) || field.entityTypes?.includes(EntityType.CorpGroup);
    const isGlossaryFilter = field.entityTypes?.includes(EntityType.GlossaryTerm);
    const isDomainFilter = field.entityTypes?.includes(EntityType.Domain);

    const [searchQuery, setSearchQuery] = useState<string | undefined>(undefined);
    const [stagedValues, setStagedValues] = useState<string[]>([]);
    const prevStagedValuesRef = useRef<string[]>([]);
    const isOpenRef = useRef(false);

    const { options: searchOptions, loading: searchLoading } = useLoadSearchOptions(field, searchQuery, !isSearchable);

    const localSearchOptions = useFilterOptionsBySearchQuery(defaultOptions, searchQuery);

    const finalSearchOptions = [...localSearchOptions, ...deduplicateOptions(localSearchOptions, searchOptions)];

    const finalDefaultOptions = defaultOptions.length ? defaultOptions : searchOptions;
    const finalOptions = searchQuery ? finalSearchOptions : finalDefaultOptions;

    const selectedValues = useMemo(() => values.map((value) => value.value), [values]);

    // Sync staged values with external selected values
    useEffect(() => {
        setStagedValues(selectedValues);
        prevStagedValuesRef.current = selectedValues;
    }, [selectedValues]);

    const options: EntitySelectOption[] = useMemo(() => {
        return finalOptions.map((option) => {
            const { icon, label } = getFilterIconAndLabel(
                field.field,
                option.value,
                entityRegistry,
                option.entity || null,
                16,
                option.displayName,
            );

            const countText = includeCount && option.count !== undefined ? ` (${option.count})` : '';

            return {
                value: option.value,
                label: `${label}${countText}`,
                icon: icon || undefined,
                entity: option.entity,
            };
        });
    }, [finalOptions, field.field, entityRegistry, includeCount]);

    const handleUpdate = useCallback(
        (newValues: string[]) => {
            // Only update staged values, not applied values
            setStagedValues(newValues);
        },
        [],
    );

    const handleClear = useCallback(() => {
        // Clear staged values and apply immediately
        setStagedValues([]);
        onChangeValues([]);
        prevStagedValuesRef.current = [];
    }, [onChangeValues]);

    const handleToggle = useCallback((newIsOpen: boolean) => {
        if (isOpenRef.current && !newIsOpen) {
            // Dropdown just closed - apply staged values
            const hasChanges =
                stagedValues.length !== prevStagedValuesRef.current.length ||
                stagedValues.some((v, i) => v !== prevStagedValuesRef.current[i]);

            if (hasChanges) {
                onChangeValues(
                    stagedValues.map((value) => {
                        const option = options.find((opt) => opt.value === value);
                        return { field: field.field, value, entity: option?.entity || null };
                    }),
                );
            }
            prevStagedValuesRef.current = stagedValues;
        }
        isOpenRef.current = newIsOpen;
    }, [stagedValues, onChangeValues, options, field.field]);

    const handleSearchChange = useCallback(
        debounce((query: string) => {
            setSearchQuery(query || undefined);
        }, 100),
        [],
    );

    const renderOptionText = useCallback(
        (option: EntitySelectOption) => {
            if (!option.entity) {
                return <span>{option.label}</span>;
            }

            if (isTagFilter) {
                return <TagOption entity={option.entity} />;
            }

            if (isOwnerFilter) {
                return <OwnerOption entity={option.entity} />;
            }

            if (isGlossaryFilter) {
                return <GlossaryTermOption entity={option.entity} />;
            }

            if (isDomainFilter) {
                return <DomainOption entity={option.entity} />;
            }

            // Default rendering with icon
            return (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {option.icon}
                    <span>{option.label}</span>
                </div>
            );
        },
        [isTagFilter, isOwnerFilter, isGlossaryFilter, isDomainFilter],
    );

    return (
        <SimpleSelect<EntitySelectOption>
            options={options}
            values={stagedValues}
            onUpdate={handleUpdate}
            onClear={handleClear}
            onToggle={handleToggle}
            isMultiSelect
            showSearch
            showClear
            onSearchChange={handleSearchChange}
            filterResultsByQuery={false}
            isLoading={searchLoading}
            placeholder={`Search for ${displayName}`}
            width="fit-content"
            selectLabelProps={{ variant: 'labeled', label: displayName }}
            renderCustomOptionText={renderOptionText}
        />
    );
}
