

# Proper State Management Implementation

## Analysis Summary

The app has `@tanstack/react-query` installed and `QueryClientProvider` mounted, but **zero pages actually use it**. Every page (18+ files) manually implements the same pattern:

```text
useState([]) + useState(loading) + useCallback(fetch) + useEffect(fetch) + useRegisterRefresh(fetch)
```

This causes: no caching (back-navigation refetches), no error states, no background refetching, duplicated boilerplate, and a manual `Ref