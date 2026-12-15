"use client"

/**
 * Conditionally loads third-party analytics/advertising tags based on the
 * shopper's consent choice, not just page load. Nothing here renders/fires
 * until: (a) ConsentContext has finished reading the stored choice
 * (isReady), and (b) the relevant category is on AND its env var is set. An
 * unset env var is the deliberate default — this scaffolding ships inert
 * until a NEXT_PUBLIC_* id is configured for a deployment.
 */

import Script from "next/script"
import { useConsent } from "@/context/ConsentContext"

export default function ConsentScripts() {
  const { isReady, preferences } = useConsent()

  if (!isReady) return null

  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID
  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID

  return (
    <>
      {preferences.analytics && gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');`}
          </Script>
        </>
      )}

      {preferences.analytics && gtmId && (
        <>
          <Script id="gtm-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());`}
          </Script>
          <Script
            src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`}
            strategy="afterInteractive"
          />
        </>
      )}

      {preferences.analytics && clarityId && (
        <Script id="clarity-init" strategy="afterInteractive">
          {`(function(c,i,a,r,i2,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=document.createElement("script");t.async=1;t.src="https://www.clarity.ms/tag/"+i2;
              i2=document.getElementsByTagName("script")[0];i2.parentNode.insertBefore(t,i2);
            })(window, document, "clarity", "script", "${clarityId}");`}
        </Script>
      )}

      {preferences.advertising && pixelId && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${pixelId}');
            fbq('track', 'PageView');`}
        </Script>
      )}

      {preferences.advertising && adsId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${adsId}`}
            strategy="afterInteractive"
          />
          <Script id="google-ads-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${adsId}');`}
          </Script>
        </>
      )}
    </>
  )
}
