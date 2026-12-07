using ScanPay.Class.Model;
using ScanPay.DataModel.Model;
using System.Globalization;
static DateTime U(string s)=>DateTime.Parse(s,CultureInfo.InvariantCulture,DateTimeStyles.AdjustToUniversal|DateTimeStyles.AssumeUniversal);
var first=U("2026-10-04T23:00:00Z");
ClassSchedule S(string rule)=>new(){Frequency="weekly",RecurrenceRule=rule,TimeZone="America/Los_Angeles"};
int count=0;
void Check(string name,Action test){test();count++;Console.WriteLine("PASS "+name);}
void Require(bool value){if(!value)throw new Exception("Assertion failed");}
Check("daily recurrence bounded",()=>Require(ClassRecurrence.GetDates(S("FREQ=DAILY"),first,first,5).Count==5));
Check("weekly keeps local wall clock over DST",()=>{var dates=ClassRecurrence.GetDates(S("FREQ=WEEKLY;COUNT=8"),first,first);var zone=TimeZoneInfo.FindSystemTimeZoneById("America/Los_Angeles");Require(dates.All(d=>TimeZoneInfo.ConvertTimeFromUtc(d,zone).Hour==16));Require(dates.Any(d=>d==U("2026-11-02T00:00:00Z")));});
Check("monthly first Saturday",()=>{var dates=ClassRecurrence.GetDates(S("FREQ=MONTHLY;BYDAY=SA;BYSETPOS=1;COUNT=4"),first,first);Require(dates.Count>0);var zone=TimeZoneInfo.FindSystemTimeZoneById("America/Los_Angeles");Require(dates.All(d=>{var local=TimeZoneInfo.ConvertTimeFromUtc(d,zone);return local.DayOfWeek==DayOfWeek.Saturday&&local.Day<=7;}));});
Check("custom interval does not reset anchor",()=>{var dates=ClassRecurrence.GetDates(S("FREQ=WEEKLY;INTERVAL=2;BYDAY=SU;COUNT=4"),first,U("2026-10-10T00:00:00Z"));Require(dates[0]==U("2026-10-18T23:00:00Z"));});
Check("COUNT exhaustion",()=>Require(ClassRecurrence.GetDates(S("FREQ=WEEKLY;COUNT=2"),first,U("2026-11-01T00:00:00Z")).Count==0));
Check("UNTIL exhaustion",()=>Require(ClassRecurrence.GetDates(S("FREQ=WEEKLY;UNTIL=20261018T230000Z"),first,U("2026-11-01T00:00:00Z")).Count==0));
Check("one-time future and past",()=>{var schedule=new ClassSchedule{Frequency="onetime"};Require(ClassRecurrence.GetDates(schedule,first,first.AddDays(-1)).Count==1);Require(ClassRecurrence.GetDates(schedule,first,first.AddDays(1)).Count==0);});
Check("unsupported EXDATE/RDATE are not claimed as implemented",()=>{foreach(var key in new[]{"EXDATE","RDATE"}){bool rejected=false;try{ClassRecurrence.ValidateRule("FREQ=DAILY;"+key+"=20261018T230000Z");}catch(InvalidOperationException){rejected=true;}Require(rejected);}});
Console.WriteLine($"{count} existing ClassRecurrence checks passed.");
namespace ScanPay.Utility.Model { public static class DefaultValue { public const string EMPTY_STRING=""; } }
