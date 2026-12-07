import { DefaultUrlSerializer, UrlTree } from '@angular/router';

export class urlSerializer extends DefaultUrlSerializer {
    override parse(url: string): UrlTree {
        // return super.parse(url.toLowerCase());

        // Check if the URL contains "go" as the second segment or a referral code
        if (url.includes('/go/') || url.includes('referral_code')) {
            return super.parse(url); // Preserve short code case and referral code
        }

        // Convert everything else to lowercase
        return super.parse(url.toLowerCase());
    }
}
