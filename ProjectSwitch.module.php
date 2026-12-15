<?php namespace ProcessWire;

class ProjectSwitch extends WireData implements Module, ConfigModule {
    public static function getModuleInfo() {
        return [
            'title' => 'Project Switch',
            'version' => '0.1.6',
            'author' => 'Unplugged',
            'summary' => 'Switch between ProcessWire projects from the admin header.',
            'icon' => 'exchange',
            'autoload' => 'template=admin',
            'singular' => true,
            'requires' => ['PHP>=7.4', 'ProcessWire>=3.0.210']
        ];
    }

    public static function parseList(string $text): array {
        $list = [];
        foreach (explode("\n", $text) as $i=>$line) {
            if (trim($line)==='') continue;
            $parts = array_map('trim', explode('|', $line));
            [$label,$url,$env] = array_pad($parts,3,'');
            $env = strtolower($env);
            if ($env === 'localhost') $env = 'local';
            if (count($parts)!==3 || !$label || strlen($label)>80 ||
                !in_array($env,['local','staging','live'],true) ||
                !filter_var($url,FILTER_VALIDATE_URL) ||
                !preg_match('~^https?://[a-z0-9.-]+(?::[0-9]+)?/[a-z0-9_./-]*$~iD',$url) ||
                preg_match('~/(?:\\.\\.?)(?:/|$)~',$url)) {
                throw new WireException('Check project on line '.($i+1).'. Use Name | Admin URL | Localhost, Staging or Live.');
            }
            $url = rtrim($url,'/').'/';
            if (isset($list[$url])) throw new WireException('Duplicate admin URL on line '.($i+1).'.');
            $list[$url] = compact('label','url','env');
        }
        return array_values($list);
    }

    public function ready() {
        $w = $this->wire();
        $c = $w->config;
        if (!$w->user->isSuperuser() || $w->page->template->name !== 'admin' || $c->ajax || $w->input->get('modal')) return;
        $file = (string)$c->projectSwitchFile;
        $current = $c->urls->httpRoot . ltrim(substr($c->urls->admin,strlen($c->urls->root)),'/');
        $text = (string)$this->projects;
        if ($file !== '') {
            if (!is_file($file) || !is_readable($file) || ($text = @file_get_contents($file))===false) {
                $this->error('Project Switch cannot read the shared list.');
                return;
            }
        }
        $csrf = $w->session->CSRF;
        $revision = hash('sha256',$text);
        if ($w->input->post('projectSwitchSave')==='1' && $w->page->id == $c->adminRootPageID) {
            if (!$csrf->hasValidToken('ProjectSwitch')) throw new WireCSRFException('Reload the page and try again.');
            try {
                $new = $w->input->post('projectSwitchList');
                if (!is_string($new) || strlen($new)>24000) throw new WireException('Invalid project list.');
                self::parseList($new);
                if ($revision !== $w->input->post('projectSwitchRevision')) throw new WireException('Projects changed. Open the list again.');
                if ($file !== '') {
                    $tmp = @tempnam(dirname($file),'ps-');
                    if (!$tmp || @file_put_contents($tmp,$new)!==strlen($new) || !@rename($tmp,$file)) {
                        if ($tmp) @unlink($tmp);
                        throw new WireException('Could not save the shared project list.');
                    }
                } elseif (!$w->modules->saveConfig($this,'projects',$new)) {
                    throw new WireException('Could not save projects.');
                }
                $this->message('Projects saved.');
            } catch (WireException $e) { $this->error($e->getMessage()); }
            $w->session->redirect($c->urls->admin,303);
            return;
        }
        try { $items = self::parseList($text); }
        catch (WireException $e) { $items=[]; $this->error($e->getMessage()); }
        $c->js('ProjectSwitch',[
            'items'=>$items,'current'=>$current,'root'=>$c->urls->root,'shared'=>$file!=='','revision'=>$revision,
            'list'=>$text,'admin'=>$c->urls->admin,'token'=>$csrf->getTokenName('ProjectSwitch'),
            'value'=>$csrf->getTokenValue('ProjectSwitch')
        ]);
        $c->styles->add($c->urls->ProjectSwitch.'switch.css?v=016');
        $c->scripts->add($c->urls->ProjectSwitch.'switch.js?v=016');
    }
}
