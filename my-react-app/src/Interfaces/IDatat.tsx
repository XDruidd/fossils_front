export default interface IDatar{
    baseData: string;
    start?: string,
    end?: string,
    frequency: string[],
    data?: string[],
    sort?: string[],
    facets?: {
        data: string,
        params: string[]
    }[]
}