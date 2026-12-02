{{/* Base name: <release>-myapp, or just <release> if it already contains the chart name */}}
{{- define "myapp.fullname" -}}
{{- if contains .Chart.Name .Release.Name -}}
{{- .Release.Name | trunc 50 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Release.Name .Chart.Name | trunc 50 | trimSuffix "-" -}}
{{- end -}}
{{- end -}}

{{/* Labels on every resource */}}
{{- define "myapp.labels" -}}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
app.kubernetes.io/part-of: studyplanner
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end -}}

{{/* Selector labels for one component. Usage: include "myapp.selectorLabels" (dict "ctx" . "component" "backend") */}}
{{- define "myapp.selectorLabels" -}}
app.kubernetes.io/name: {{ .component }}
app.kubernetes.io/instance: {{ .ctx.Release.Name }}
{{- end -}}

{{/* Resource names */}}
{{- define "myapp.frontendName" -}}{{ include "myapp.fullname" . }}-frontend{{- end -}}
{{- define "myapp.backendName" -}}{{ include "myapp.fullname" . }}-backend{{- end -}}
{{- define "myapp.databaseName" -}}{{ include "myapp.fullname" . }}-mysql{{- end -}}
{{- define "myapp.configName" -}}{{ include "myapp.fullname" . }}-config{{- end -}}
{{- define "myapp.secretName" -}}{{ include "myapp.fullname" . }}-secret{{- end -}}
