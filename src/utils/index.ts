function normalizeRows(data: string | string[]) {
    if (!data) return []
    if (Array.isArray(data)) return data
    return [data]
}

export { normalizeRows }