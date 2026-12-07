export class Campaign {
    name: string  | undefined;
    remaining: string  | undefined;
    raised: string  | undefined;
    percentRaised: string  | undefined;
    targetAmount: string  | undefined;
    image: string  | undefined;
    gifts: number  | undefined;
    startDate: string  | undefined;
    endDate: string  | undefined;
    status: string  | undefined;
    qrImage:string | undefined;
    desc: string | undefined
};
export class User {
    account_id: string  | undefined;
    expires_in: number | undefined;
    first_name: string | undefined;
    token: string | undefined;
    password: string | undefined;
    pin_set: boolean | undefined;
    refresh_token: string | undefined;
    status_code: number | undefined;
    status_message: string | undefined;
    username: string | undefined;
    time_issue: string | undefined;
};