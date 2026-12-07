export function appInitializer() {
    return () => new Promise<void>(resolve => {
        // wait for facebook sdk to initialize before starting the angular app
        window['fbAsyncInit'] = function () {
            FB.init({
                appId: '818089353281779',
                cookie: true,
                xfbml: true,
                version: 'v19.0'
            });
            // auto authenticate with the api if already logged in with facebook
            FB.getLoginStatus(({authResponse}) => {
                if (authResponse) {
                    alert(authResponse);
                } else {
                  resolve()
                }
            });
        };

        // load facebook sdk script
        (function (d, s, id) {

            var js: any, fjs = d.getElementsByTagName(s)[0];
            if (d.getElementById(id)) { return; }
            js = d.createElement(s); js.id = id;
            js.src = "https://connect.facebook.net/en_US/sdk.js";
            fjs.parentNode.insertBefore(js, fjs);
        }(document, 'script', 'facebook-jssdk'));
    });
}
