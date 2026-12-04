package com.example.weatherforecast.model;

public class ForecastDay {
    private String date;
    private String temperature;
    private String minimum;
    private String maximum;
    private String condition;
    private String icon;

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getTemperature() { return temperature; }
    public void setTemperature(String temperature) { this.temperature = temperature; }
    public String getMinimum() { return minimum; }
    public void setMinimum(String minimum) { this.minimum = minimum; }
    public String getMaximum() { return maximum; }
    public void setMaximum(String maximum) { this.maximum = maximum; }
    public String getCondition() { return condition; }
    public void setCondition(String condition) { this.condition = condition; }
    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }
}
