# Project Switch

**0.1.8 Beta** · Unplugged Tools

Switch between ProcessWire admin panels from the header. Jump from a local site to staging or live, or keep shortcuts to several client projects in one place.

![Project Switch menu showing green Localhost, amber Staging and red Live links](screenshots/project-menu.png)

Only superusers can see and edit the menu. Ctrl-click or Cmd-click a destination to open it in a new tab. Each site handles its own login.

## Installation

1. Place the module in `site/modules/ProjectSwitch/` with `ProjectSwitch.module.php` directly inside.
2. In the ProcessWire admin, select **Modules → Refresh**, then install **Project Switch**.
3. Open the project menu in the header and choose **Manage projects**.

Install the module on each site where you want the menu. You can link to any admin panel, including one without Project Switch.

Tested with AdminThemeReno on ProcessWire 3.0.261. AdminThemeUikit desktop support is experimental.

## Environment colors

Open **Modules → Configure → Project Switch** and enter a six-digit HEX code with or without # or click a color swatch for Localhost, Staging or Live. Save and reload open admin tabs. Your choices apply to the header and menu on this installation, even when projects are shared. When upgrading from 0.1.6, run **Modules → Refresh** first.

## Manage projects

Enter one destination per line. Replace the example addresses with your actual admin URLs, including the protocol and admin path.

    My Website Localhost | http://localhost/mywebsite/admin/ | Localhost
    My Website Staging | https://staging.mywebsite.example/admin/ | Staging
    My Website Live | https://www.mywebsite.example/admin/ | Live

![Manage projects dialog with a name, admin URL and environment on each line](screenshots/manage-projects.png)

Save any page edits before selecting **Save projects**. Saving the list returns you to the admin home page.

The header uses the installation folder or hostname to identify the current site. Add its exact admin URL to override the name and color. Existing lists can still use `Local` for `Localhost`.

The module marks local addresses green and common staging hostnames amber. Other hosts default to red. Always check the URL before making changes on a live site.

## Shared list

By default each installation stores its list separately. To share a list across trusted installations on one machine, create a UTF-8 text file outside the web root and add this line to each site/config.php with your own path.

    $config->projectSwitchFile = 'C:/private/projects.txt';

PHP must be able to read the file and write in its directory. All participating superusers can change destinations for everyone. Only use this with mutually trusted sites. Do not include passwords, tokens or query parameters.

## Sessions

These are normal links. Log in separately on each site. Use a distinct sessionName per installation on the same host. The module does not change cookies or provide single sign-on. Use the same protocol and hostname you use when logging in.

## Removal

Uninstall the module and remove the optional config line. The shared list is left in place.

## License

Project Switch is available under the [MIT License](LICENSE).
