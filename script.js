document.getElementById("Hound").addEventListener("click", async() => {
    const houndButton = document.getElementById("Hound")
    houndButton.classList.add('loading');


    const broser_api = navigator.userAgent.includes("Chrome") ? chrome : browser;
    const [tab] = await broser_api.tabs.query({ active: true, currentWindow: true });

    const results = await broser_api.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractLinks
    });
    houndButton.classList.remove('loading');


    // code for extension's tab
    const { js_files, links, params, domains, urls_in_js } = results[0].result

    let paramItems = document.getElementById("param-items")
    let paramBadge = document.getElementById("params-badge")

    let domainItems = document.getElementById("domain-items")
    let domainBadge = document.getElementById("domains-badge")

    let jsItems = document.getElementById("js-items")
    let jsBadge = document.getElementById("js-badge")

    let url_in_js_Items = document.getElementById("url-in-js-items")
    let url_in_js_Badge = document.getElementById("url-in-js-badge")

    let linkItems = document.getElementById("link-items")
    let linkBadge = document.getElementById("links-badge")

    paramItems.innerHTML = ""
    domainItems.innerHTML = ""
    jsItems.innerHTML = ""
    url_in_js_Items.innerHTML = ""
    linkItems.innerHTML = ""

    paramBadge.textContent = params.length
    domainBadge.textContent = domains.length
    jsBadge.textContent = js_files.length
    url_in_js_Badge.textContent = urls_in_js.length
    linkBadge.textContent = links.length

    if (params.length > 0) document.querySelector(".copy-button.param").style.display = "block"
    if (params.length > 0) document.querySelector("#switch-div").style.display = "block"

    if (domains.length > 0) document.querySelector(".copy-button.domains").style.display = "block"
    if (js_files.length > 0) document.querySelector(".copy-button.js").style.display = "block"
    if (urls_in_js.length > 0) document.querySelector(".copy-button.url-in-js").style.display = "block"
    if (links.length > 0) document.querySelector(".copy-button.link").style.display = "block"


    for (param of params) {
        paramItems.innerHTML += `
        <li>${param}</li>
    `
    }
    for (domain of domains) {
        domainItems.innerHTML += `
        <li>${domain}</li>
    `
    }
    for (js of js_files) {
        jsItems.innerHTML += `
        <li>${js}</li>
    `
    }

    for (js_url of urls_in_js) {
        url_in_js_Items.innerHTML += `
        <li>${js_url}</li>
    `
    }
    for (link of links) {
        linkItems.innerHTML += `
        <li>${link}</li>
    `
    }
});

function extractLinks() {
    // code for do process on target's page 
    let params = [];
    let domains = [];
    let js_files = [];
    let links = [];
    let urls_in_js = [];



    document.querySelectorAll("[src]").forEach((el) => {
        let link = el.src
        if (typeof link === "string") {
            if (!links.includes(link)) links.push(link)
        }
    });

    document.querySelectorAll("[href]").forEach((el) => {
        let link = el.href
        if (typeof link === "string") {
            if (!links.includes(link)) links.push(link)
        }
    });

    document.querySelectorAll("[action]").forEach((el) => {
        let link = el.action
        if (typeof link === "string") {
            if (!links.includes(link)) links.push(link)
        }
    });

    document.querySelectorAll("[name]").forEach((el) => {
        let param = el.name
        if (typeof param === "string") {
            if (!params.includes(param)) params.push(param)
        }
    })

    for (let link of links) { // extract js file from links array
        if (link.endsWith(".js") && !js_files.includes(link)) {
            js_files.push(link)
        }
        let domain = link.split("/")[2]
        if (!domains.includes(domain)) {
            domains.push(domain)
        }
    }


    // doing process on js files
    if (js_files) {
        const httpRegex = /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_+.~#?&/=]*)/g;
        const endpointRegex = /(?:^|[^a-zA-Z0-9])(\/(?:[^\s"'<>?#]+)(?:\?[^\s"'<>#]+)?)/

        for (const js_file of js_files) {
            const http = new XMLHttpRequest()
            http.open("GET", js_file, false)
            http.onload = function(){
                if (http.readyState === 4){
                    js_content = http.responseText
                }
            }
            
            try {
                http.send()
                
                // loking for https and http urls
                matches = js_content.match(httpRegex);
                if (matches) {
                    matches.forEach((url) => {
                        if (!urls_in_js.includes(url)) {
                            urls_in_js.push(url);
                        }
                    });
                }

                // matches = js_content.match(endpointRegex);
                // if (matches) {
                //     matches.forEach((url) => {
                //         if (!urls_in_js.includes(url)) {
                //             urls_in_js.push(url);
                //         }
                //     });
                // }
            }catch (err){
                console.log(err)
            }
        }
    };

    // adding domains that founded in js files to domains list
    links = links.filter(link => !js_files.includes(link)); // removing js links from links array
    if (urls_in_js) {
        for (url of urls_in_js) {
            let domain = url.split("/")[2]

            if (!domains.includes(domain)) {
                domains.push(domain)
            }
        }
    }

    // sorting assets   
    params.sort((a, b) => a.length - b.length);
    const origin_domain = location.hostname.split(".").slice(-2, -1)[0]

    domains.sort((a, b) => {
        const aIsDomain = a.includes(origin_domain);
        const bIsDomain = b.includes(origin_domain);

        if (aIsDomain && bIsDomain) {
            if (a.length !== b.length) {
                return a.length - b.length;
            }
            return a.localeCompare(b);
        }
        if (aIsDomain) return -1;
        if (bIsDomain) return 1;
        if (a.length !== b.length) {
            return a.length - b.length;
        }
        return a.localeCompare(b);
    });

    js_files.sort((a, b) => {
        const aIsDomain = a.includes(origin_domain);
        const bIsDomain = b.includes(origin_domain);

        if (aIsDomain && bIsDomain) {
            if (a.length !== b.length) {
                return a.length - b.length;
            }
            return a.localeCompare(b);
        }
        if (aIsDomain) return -1;
        if (bIsDomain) return 1;
        if (a.length !== b.length) {
            return a.length - b.length;
        }
        return a.localeCompare(b);
    });

    urls_in_js.sort((a, b) => {
        const aIsDomain = a.includes(origin_domain);
        const bIsDomain = b.includes(origin_domain);

        if (aIsDomain && bIsDomain) {
            if (a.length !== b.length) {
                return a.length - b.length;
            }
            return a.localeCompare(b);
        }
        if (aIsDomain) return -1;
        if (bIsDomain) return 1;
        if (a.length !== b.length) {
            return a.length - b.length;
        }
        return a.localeCompare(b);
    });

    links.sort((a, b) => {
        const aIsDomain = a.includes(origin_domain);
        const bIsDomain = b.includes(origin_domain);

        if (aIsDomain && bIsDomain) {
            if (a.length !== b.length) {
                return a.length - b.length;
            }
            return a.localeCompare(b);
        }
        if (aIsDomain) return -1;
        if (bIsDomain) return 1;
        if (a.length !== b.length) {
            return a.length - b.length;
        }
        return a.localeCompare(b);
    });

    // console.log("js:",js_files)
    // console.log("urls in js files: ",urls_in_js)
    // console.log("params: ",params)
    // console.log("domains:", domains)
    console.log("urls in js:", urls_in_js)

    return {
        links,
        js_files,
        params,
        domains,
        urls_in_js
    };
}

function showNotification(elem, stayMs = 800) {
    if (elem._stayTimer) {
        clearTimeout(elem._stayTimer);
        elem._stayTimer = null;
    }
    if (elem._hiddenTimer) {
        clearTimeout(elem._hiddenTimer);
        elem._hiddenTimer = null;
    }

    const cs = getComputedStyle(elem);
    let trans = cs.getPropertyValue('--transition-ms').trim() || '250ms';
    let transitionMs = parseInt(trans.replace('ms', '')) || 250;

    elem.style.visibility = 'visible';
    void elem.offsetWidth;

    elem.classList.add('show');
    elem._stayTimer = setTimeout(() => {
        elem.classList.remove('show');

        elem._hiddenTimer = setTimeout(() => {
            elem.style.visibility = 'hidden';
            elem._hiddenTimer = null;
        }, transitionMs);

        elem._stayTimer = null;
    }, stayMs);
}

function changeParamMode(keyword = "naku") {
    let param_checkbox = document.getElementById("param_quary_mode_switch")
    let isChecked = param_checkbox.checked

    if (isChecked) {
        parameters = param_checkbox.parentElement.parentElement.parentElement.parentElement
            .querySelector(".list")
            .textContent
            .trim()
            .split(/\n+/)
            .map(item => item.trim())
            .filter(item => item.length > 0);

        if (parameters) {
            let qs = "?"
            let x = 1
            let keyword = "naku"
            document.getElementById("keyword-hook-input").style.visibility = "visible"

            for (param of parameters) {
                param_with_value = x != parameters.length ? `${param}=${keyword}${x}&` : `${param}=${keyword}${x}`
                qs += param_with_value
                x += 1
            }
            document.getElementById("param-items").innerHTML = `<li>${qs}</li>`
        }
    } else {
        let params_with_value = param_checkbox.parentElement.parentElement.parentElement.parentElement
            .querySelector(".list")
            .textContent
            .replace("?", "")
            .split("&")


        if (params_with_value) {
            document.getElementById("keyword-hook-input").style.visibility = "hidden"
            let params = []
            for (item of params_with_value) {
                let param_name = item.split("=")[0]
                params.push(param_name)
            }
            let paramItems = document.getElementById("param-items")
            paramItems.textContent = ""
            for (param of params) {
                paramItems.innerHTML += `
        <li>${param}</li>
        `
            }
        }
    }
}

function changeKeyWord(keyword) {
    let param_checkbox = document.getElementById("param_quary_mode_switch")
    let isChecked = param_checkbox.checked
    if (isChecked && parameters) {
        let qs = "?";
        let x = 1
        for (param of parameters) {
            param_with_value = x != parameters.length ? `${param}=${keyword}${x}&` : `${param}=${keyword}${x}`
            qs += param_with_value
            x += 1
        }
        document.getElementById("param-items").innerHTML = `<li>${qs}</li>`
    }
}

// mamad

// keyword-hook-input
document.getElementById("keyword-hook-input")
    .addEventListener("input", function(e) {
        changeKeyWord(e.target.value);
    });

document.getElementById("param_quary_mode_switch")
    .addEventListener("change", function(e) {
        changeParamMode();
    });


// copy button 
document.querySelectorAll(".copy-button").forEach(function(btn) {
    btn.addEventListener("click", function() {
        let notificationELM = btn.parentElement.querySelector(".notification")
        showNotification(notificationELM)


        let keywords = this.parentElement.parentElement
            .querySelector(".list")
            .textContent
            .trim()
            .split(/\n+/)
            .map(item => item.trim())
            .filter(item => item.length > 0);

        let words = keywords.join("\n"); // 👈 تمیزتر از replaceAll

        navigator.clipboard.writeText(words);
    });
});