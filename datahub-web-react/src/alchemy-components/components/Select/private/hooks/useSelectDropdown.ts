import React, { useCallback, useEffect, useState } from 'react';

import { useIsVisible } from '@components/components/Select/private/hooks/useIsVisible';
import useClickOutside from '@components/components/Utils/ClickOutside/useClickOutside';

export default function useSelectDropdown(
    defaultOpen: boolean,
    selectRef: React.RefObject<Element>,
    dropdownRef: React.RefObject<Element>,
    visibilityDeps: React.DependencyList = [],
    onClose?: () => void,
    onToggle?: (isOpen: boolean) => void,
) {
    const [isOpen, setIsOpen] = useState<boolean>(defaultOpen);
    const prevIsOpenRef = React.useRef<boolean>(defaultOpen);
    const isVisible = useIsVisible(selectRef, visibilityDeps);

    const open = useCallback(() => setIsOpen(true), []);

    const close = useCallback(() => {
        setIsOpen(false);
        onClose?.();
    }, [onClose]);

    const toggle = useCallback(() => {
        setIsOpen((prev) => !prev);
    }, []);

    // Automaticly closes the dropdown when a click is outside of the select or it's dropdown
    useClickOutside(close, { wrappers: [selectRef, dropdownRef] });

    // Automaticly closes the dropdown when the select is not visible
    useEffect(() => {
        if (!isVisible) close();
    }, [isVisible, close]);

    // Call onToggle when isOpen changes (no side effects in state setters)
    useEffect(() => {
        if (prevIsOpenRef.current !== isOpen) {
            onToggle?.(isOpen);
            prevIsOpenRef.current = isOpen;
        }
    }, [isOpen, onToggle]);

    return { isOpen, isVisible, open, close, toggle };
}
