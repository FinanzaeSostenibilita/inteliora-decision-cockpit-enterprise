import React, {
    createContext,
    useContext,
    useMemo,
    useState,
    useCallback
} from "react";

const EnterpriseWidgetContext = createContext(null);

export function EnterpriseWidgetProvider({

    children,
    initialState = {}

}) {

    const [state, setState] = useState(initialState);

    const setWidgetState = useCallback((widgetId, value) => {

        setState(previous => ({

            ...previous,

            [widgetId]: {

                ...(previous[widgetId] || {}),

                ...value

            }

        }));

    }, []);

    const removeWidgetState = useCallback((widgetId) => {

        setState(previous => {

            const clone = { ...previous };

            delete clone[widgetId];

            return clone;

        });

    }, []);

    const clear = useCallback(() => {

        setState({});

    }, []);

    const value = useMemo(() => ({

        state,

        setWidgetState,

        removeWidgetState,

        clear

    }), [

        state,
        setWidgetState,
        removeWidgetState,
        clear

    ]);

    return (

        <EnterpriseWidgetContext.Provider value={value}>

            {children}

        </EnterpriseWidgetContext.Provider>

    );

}

export function useEnterpriseWidgetContext() {

    const context = useContext(EnterpriseWidgetContext);

    if (!context) {

        throw new Error(
            "useEnterpriseWidgetContext must be used inside EnterpriseWidgetProvider"
        );

    }

    return context;

}

export default EnterpriseWidgetContext;